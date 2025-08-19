## mcp-ask-gemini

An MCP server that exposes a single tool `ask_gemini` to query Google's Gemini models using the official
`@google/generative-ai` SDK.

### Features

- Executable via `npx` (no install required)
- Accepts API key, model name, and optional system prompt
- Temperature, topP, maxTokens, and stripThinkingTags with sensible defaults
- Implements exactly one MCP tool: `ask_gemini`
- Robust error handling for API/auth/network/rate limit issues
- TypeScript, MCP stdio transport

### Installation

You can run directly with npx:

- npx mcp-ask-gemini --api-key $GOOGLE_API_KEY --model gemini-1.5-pro

Or install locally:

- npm install mcp-ask-gemini
- npx mcp-ask-gemini --api-key $GOOGLE_API_KEY --model gemini-1.5-pro

### Configuration

You can pass configuration via CLI flags or environment variables. Defaults live in config/defaults.json, and everything
there is user-overridable.

Required:

- --api-key or env API_KEY
- --model or env MODEL (e.g., gemini-1.5-pro, gemini-1.5-flash). Defaults to config/defaults.json if not provided.

Optional:

- --system-prompt or env SYSTEM_PROMPT (defaults to config/defaults.json)
- --temperature or env TEMPERATURE (number; defaults to config/defaults.json)
- --topP or env TOPP (number; defaults to config/defaults.json)
- --maxTokens or env MAXTOKENS (number; defaults to config/defaults.json)
- --stripThinkingTags or env STRIPTHINKINGTAGS (boolean; defaults to config/defaults.json). Strips <think>...</think>
  and <thinking>...</thinking> blocks.

Examples:

- npx mcp-ask-gemini --api-key $GOOGLE_API_KEY --model gemini-1.5-pro
- API_KEY=$GOOGLE_API_KEY MODEL=gemini-1.5-flash npx mcp-ask-gemini
- API_KEY=$GOOGLE_API_KEY MODEL=gemini-1.5-pro SYSTEM_PROMPT="You are a helpful assistant." npx mcp-ask-gemini
- API_KEY=$GOOGLE_API_KEY npx mcp-ask-gemini  (uses default model and generation settings)

### MCP Tool: ask_gemini

- name: ask_gemini
- input: { prompt: string }
- output: Gemini model text response (or an error message with isError=true)

### Using with MCP clients

This server uses stdio transport, so configure your MCP client to launch the command and connect via stdio.

Example (MCP Inspector):

- Command: npx
- Args: mcp-ask-gemini --api-key $GOOGLE_API_KEY --model gemini-1.5-pro

### Error Handling

The server returns useful messages for:

- Invalid API keys (authentication errors)
- Invalid or unavailable model names
- Rate limiting / quota exceeded
- Network / connectivity issues

### Development

- npm install
- npm run build
- node dist/cli.js --api-key $GOOGLE_API_KEY --model gemini-1.5-pro

### Environment Variables

- API_KEY: Google Gemini API key
- MODEL: Gemini model name
- SYSTEM_PROMPT: Optional system prompt
- TEMPERATURE: Optional number override
- TOPP: Optional number override
- MAXTOKENS: Optional number override
- STRIPTHINKINGTAGS: Optional boolean override (1/0, true/false, yes/no)

### License

MIT

