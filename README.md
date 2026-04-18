# web-search-in-mcp

An MCP server that provides a `web_search` tool for performing Google searches.

## Why?

Many AI agents (like OpenClaw) only ship with a `web_fetch` tool that requires a pre-known URL. They have no way to dynamically decide *what* to search for. This MCP server fills that gap — it mocks a Google search request and returns structured results, giving any agent the capability to do dynamic web search.

**You don't need this** if your agent already has a built-in search engine (e.g. Claude Code, GitHub Copilot). This is for agents that only have URL-based web fetching.

## Install

```bash
npm install -g web-search-in-mcp
```

## Usage

Add to your MCP client's configuration. Most clients use a JSON config like this:

```json
{
  "mcpServers": {
    "web-search": {
      "command": "npx",
      "args": ["web-search-in-mcp"]
    }
  }
}
```

Refer to your agent's documentation for the exact config file location and format.

## Tool

### `web_search`

Search Google and return structured results.

**Parameters:**
- `query` (string, required) — the search query
- `num_results` (number, optional, default 10) — number of results (1-20)

**Returns:** JSON array of `{ title, url, snippet }` objects.

## Development

```bash
git clone <repo-url> && cd web-search-in-mcp
npm install
npm run build
npm test          # run tests
npm run test:watch # run tests in watch mode
```
