# Web Search MCP Server — Design Spec

## Overview

A TypeScript MCP server that exposes a `web_search` tool, allowing any MCP-compatible agent to perform web searches dynamically. Agents that lack built-in web search (like OpenClaw) can install this server to gain the ability to search the web based on their own reasoning, without needing a pre-known URL.

## Motivation

Most agents' built-in web tools require a specific URL. Agents need to dynamically decide *what* to search. This MCP server bridges that gap by providing a search tool that accepts a query string and returns structured results.

## Architecture

```
Agent (OpenClaw, etc.)
  ↕ MCP stdio transport
MCP Server (Node.js process)
  └── web_search tool
        → HTTP GET https://html.duckduckgo.com/html/?q=...
        → Parse HTML with cheerio
        → Return structured results
```

The server communicates over stdio, the standard MCP transport. No HTTP server, no ports, no auth — just a child process the agent spawns.

## Tool: `web_search`

### Input

| Parameter     | Type   | Required | Default | Description                  |
|---------------|--------|----------|---------|------------------------------|
| `query`       | string | yes      | —       | The search query             |
| `num_results` | number | no       | 10      | Number of results to return  |

### Behavior

1. URL-encode the query
2. Fetch `https://html.duckduckgo.com/html/?q=<encoded_query>` with browser-like headers (User-Agent, Sec-Fetch-*)
3. Parse the HTML response with `cheerio`
4. Extract search result blocks: title, URL, snippet
5. Filter out ad results
6. Unwrap DuckDuckGo redirect URLs (`uddg` parameter)
7. Return the results as structured data, limited to `num_results`

### Output

Array of objects:

```typescript
interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}
```

### Error Handling

- If DuckDuckGo returns a non-ok response, return a clear error message
- Network errors (DNS, timeout) are surfaced as tool errors
- A 10-second fetch timeout prevents indefinite hangs

## Search HTML Parsing Strategy

DuckDuckGo's HTML endpoint (`html.duckduckgo.com/html/`) returns server-rendered HTML that doesn't require JavaScript. Each organic result uses these selectors:

- `.result:not(.result--ad)` — result container (excluding ads)
- `.result__a` — title text and link href
- `.result__snippet` — description text

DuckDuckGo wraps URLs in redirect links (`//duckduckgo.com/l/?uddg=<encoded_url>`). The parser unwraps these to extract the actual destination URL.

Since DuckDuckGo can change their HTML at any time, the parsing logic is isolated in `search.ts` so it can be updated independently.

## Anti-Bot Considerations

DuckDuckGo's HTML endpoint is more scraping-friendly than Google, but still requires browser-like request headers to avoid bot detection (anomaly modal). The key headers are:

- `User-Agent` — realistic Chrome user agent
- `Sec-Fetch-Dest: document`
- `Sec-Fetch-Mode: navigate`
- `Sec-Fetch-Site: none`

This approach works well for low-to-moderate query volumes (the typical agent use case).

## Dependencies

| Package                       | Purpose                    |
|-------------------------------|----------------------------|
| `@modelcontextprotocol/sdk`  | MCP server framework       |
| `cheerio`                     | HTML parsing               |
| `typescript`                  | Build toolchain            |

## Project Structure

```
web-search-in-mcp/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts      # MCP server setup, tool registration, stdio transport
│   └── search.ts     # Web search: fetch + parse logic
```

## Installation (for end users)

```bash
npm install -g web-search-in-mcp
```

Users configure their MCP client to use this server:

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

## Out of Scope

- Page content fetching (`fetch_page`) — may be added later
- Multiple search engine backends — DuckDuckGo only for now
- API key-based search — this server uses direct HTML scraping
- Caching of search results
- Proxy support
