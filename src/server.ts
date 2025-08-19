import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";
import {GoogleGenerativeAI, GenerativeModel} from "@google/generative-ai";

const description = "Enables LLMs to consult with Google's Gemini models for additional insights, analysis, or alternative perspectives";
const title = "Consult Gemini";
const describe = "Query or prompt to send to Gemini for consultation";

export interface GeminiConfig {
    apiKey: string;
    model: string;
    systemPrompt?: string;
    temperature?: number;
    topP?: number;
    maxTokens?: number;
    stripThinkingTags?: boolean;
}

function buildErrorMessage(err: unknown): string {
    if (typeof err === "string") return err;
    if (err && typeof err === "object") {
        const anyErr = err as any;
        if (anyErr?.error?.message) return anyErr.error.message as string;
        if (anyErr?.message) return anyErr.message as string;
        try {
            return JSON.stringify(anyErr);
        } catch {
        }
    }
    return "Unknown error";
}

function stripThinking(text: string): string {
    // Remove <think>...</think> and <thinking>...</thinking> blocks including the tags
    return text
        .replace(/<\s*think\s*>[\s\S]*?<\s*\/\s*think\s*>/gi, "")
        .replace(/<\s*thinking\s*>[\s\S]*?<\s*\/\s*thinking\s*>/gi, "");
}

export function createServer(config: GeminiConfig) {
    const server = new McpServer({name: "mcp-ask-gemini", version: "0.1.0"});

    let model: GenerativeModel;
    try {
        const genai = new GoogleGenerativeAI(config.apiKey);
        model = genai.getGenerativeModel({model: config.model});
    } catch (err) {
        const msg = `Failed to initialize Gemini SDK: ${buildErrorMessage(err)}`;
        server.registerTool(
            "ask_gemini",
            {
                title: title,
                description: description,
                inputSchema: {prompt: z.string()}
            },
            async () => ({content: [{type: "text", text: msg}], isError: true})
        );
        return server;
    }

    server.registerTool(
        "ask_gemini",
        {
            title: title,
            description: description,
            inputSchema: {prompt: z.string().describe(describe)}
        },
        async ({prompt}) => {
            try {
                const userText = config.systemPrompt
                    ? `${config.systemPrompt}\n\n${prompt}`
                    : prompt;

                const result = await model.generateContent({
                    generationConfig: {
                        temperature: config.temperature,
                        topP: config.topP,
                        maxOutputTokens: config.maxTokens,
                    },
                    contents: [
                        {role: "user", parts: [{text: userText}]}
                    ]
                });

                const response = result.response;
                const text = response?.text ? response.text() : response?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("\n");
                if (!text) {
                    return {content: [{type: "text", text: "Empty response from Gemini"}], isError: true};
                }
                const finalText = config.stripThinkingTags ? stripThinking(text) : text;
                return {content: [{type: "text", text: finalText}]};
            } catch (err) {
                const msg = buildErrorMessage(err);
                let detail = msg;
                if (/permission/i.test(msg) || /unauthorized/i.test(msg) || /invalid api key/i.test(msg)) {
                    detail = `Authentication error with Google Gemini API. Please verify your API key. Details: ${msg}`;
                } else if (/not found/i.test(msg) || /model/i.test(msg)) {
                    detail = `Invalid or unavailable model name "${config.model}". Details: ${msg}`;
                } else if (/rate/i.test(msg) || /quota/i.test(msg) || /exceed/i.test(msg)) {
                    detail = `Rate limit or quota exceeded when calling Gemini. Consider retrying later. Details: ${msg}`;
                } else if (/network/i.test(msg) || /fetch/i.test(msg) || /timeout/i.test(msg)) {
                    detail = `Network issue contacting Gemini API. Check connectivity and try again. Details: ${msg}`;
                }
                return {content: [{type: "text", text: detail}], isError: true};
            }
        }
    );

    return server;
}

export async function runServer(config: GeminiConfig) {
    const server = createServer(config);
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

