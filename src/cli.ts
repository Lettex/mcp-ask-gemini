#!/usr/bin/env node
import {runServer} from "./server.js";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, resolve} from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultsPath = resolve(__dirname, "../config/defaults.json");
const defaults = JSON.parse(readFileSync(defaultsPath, "utf8"));

function getEnvOrArg(name: string, alias?: string): string | undefined {
    const flag = `--${name}`;
    const aliasFlag = alias ? `-${alias}` : undefined;
    const idx = process.argv.findIndex((a) => a === flag || (aliasFlag && a === aliasFlag));
    if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];

    // Support multiple ENV naming styles: API_KEY, APIKEY, apiKey
    const camel = name.replace(/-([a-z])/g, (_, c) => (c ? c.toUpperCase() : ""));
    const upperCamel = camel.toUpperCase();
    const upperSnake = name.toUpperCase().replace(/-/g, "_");
    return (
        process.env[upperSnake] ||
        process.env[upperCamel] ||
        process.env[camel]
    );
}

function getNumber(name: string, alias?: string, fallback?: number): number | undefined {
    const v = getEnvOrArg(name, alias);
    if (v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function getBoolean(name: string, alias?: string, fallback?: boolean): boolean | undefined {
    const v = getEnvOrArg(name, alias);
    if (v === undefined) return fallback;
    const val = v.toLowerCase();
    if (["1", "true", "yes", "on"].includes(val)) return true;
    if (["0", "false", "no", "off"].includes(val)) return false;
    return fallback;
}

async function main() {
    const apiKey = getEnvOrArg("api-key", "k");
    const model = getEnvOrArg("model", "m") || defaults.model;
    const systemPrompt = getEnvOrArg("system-prompt", "s") ?? defaults.systemPrompt;
    const temperature = getNumber("temperature", "t", defaults.temperature);
    const topP = getNumber("topP", undefined, defaults.topP);
    const maxTokens = getNumber("maxTokens", undefined, defaults.maxTokens);
    const stripThinkingTags = getBoolean("stripThinkingTags", undefined, defaults.stripThinkingTags);

    if (!apiKey) {
        // Important: don't console.log regular text to stdout; MCP uses stdio
        console.error("Missing required --api-key or env API_KEY");
        process.exit(1);
    }
    if (!model) {
        console.error("Missing required --model or env MODEL");
        process.exit(1);
    }

    await runServer({apiKey, model, systemPrompt, temperature, topP, maxTokens, stripThinkingTags});
}

main().catch((err) => {
    console.error("Failed to start mcp-ask-gemini:", err);
    process.exit(1);
});

