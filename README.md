# web-search-in-mcp

An MCP server that provides a `web_search` tool for performing Google searches. Install it in any MCP-compatible agent (Claude Code, OpenClaw, etc.) to give the agent the ability to search the web dynamically.

## Setup

```bash
npm install
npm run build
```

## Usage

Add to your MCP client configuration. For Claude Code (`~/.claude/settings.json`):

```json
{
  "mcpServers": {
    "web-search": {
      "command": "node",
      "args": ["/absolute/path/to/web-search-in-mcp/dist/index.js"]
    }
  }
}
```

## Tool

### `web_search`

Search Google and return structured results.

**Parameters:**
- `query` (string, required) — the search query
- `num_results` (number, optional, default 10) — number of results (1-20)

**Returns:** JSON array of `{ title, url, snippet }` objects.

## Development

```bash
npm test          # run tests
npm run test:watch # run tests in watch mode
npm run build     # compile TypeScript
```
