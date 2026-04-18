# web-search-in-mcp

[![npm version](https://img.shields.io/npm/v/web-search-in-mcp)](https://www.npmjs.com/package/web-search-in-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

An [MCP](https://modelcontextprotocol.io/) server that gives AI agents the ability to search the web. It scrapes DuckDuckGo and returns structured results — no API key required.

## Why?

Many AI agents only ship with a `web_fetch` tool that requires a **pre-known URL**. They have no way to dynamically decide *what* to search for.

This MCP server fills that gap — install it, and your agent can perform web searches based on its own reasoning.

> **You don't need this** if your agent already has a built-in search engine (e.g. Claude Code, GitHub Copilot). This is for agents that only have URL-based web fetching, like [OpenClaw](https://github.com/nicepkg/openclaw).

## Quick Start

### Install

```bash
npm install -g web-search-in-mcp
```

### Configure Your MCP Client

Add the following to your MCP client's configuration file:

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

## Tool Reference

### `web_search`

Search the web and return structured results.

| Parameter     | Type   | Required | Default | Description                  |
|---------------|--------|----------|---------|------------------------------|
| `query`       | string | yes      | —       | The search query             |
| `num_results` | number | no       | 10      | Number of results (1–20)     |

**Response:**

```json
[
  {
    "title": "Example Page",
    "url": "https://example.com",
    "snippet": "A short description of the page content."
  }
]
```

## How It Works

```
Agent (OpenClaw, etc.)
  ↕ MCP stdio transport
MCP Server (this package)
  └── web_search tool
        → Fetch https://html.duckduckgo.com/html/?q=...
        → Parse HTML with cheerio
        → Return structured results
```

- Uses DuckDuckGo's HTML endpoint — no JavaScript rendering needed
- Filters out ads, unwraps redirect URLs
- 10-second timeout to prevent hangs
- No API key, no headless browser, no external dependencies beyond `cheerio`

## Development

```bash
git clone https://github.com/lvxiaoxin/web-search-in-mcp.git
cd web-search-in-mcp
npm install
npm run build
npm test
```

## License

[MIT](LICENSE)
