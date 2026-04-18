# Web Search MCP Server — Design Spec

## Overview

A TypeScript MCP server that exposes a `web_search` tool, allowing any MCP-compatible agent to perform Google searches dynamically. Agents that lack built-in web search (like OpenClaw) can install this server to gain the ability to search the web based on their own reasoning, without needing a pre-known URL.

## Motivation

Most agents' built-in web tools require a specific URL. Agents need to dynamically decide *what* to search. This MCP server bridges that gap by providing a search tool that accepts a query string and returns structured results.

## Architecture

```
Agent (OpenClaw, Claude Code, etc.)
  ↕ MCP stdio transport
MCP Server (Node.js process)
  └── web_search tool
        → HTTP GET https://www.google.com/search?q=...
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
2. Fetch `https://www.google.com/search?q=<encoded_query>&num=<num_results>` with a realistic browser User-Agent header
3. Parse the HTML response with `cheerio`
4. Extract search result blocks: title, URL, snippet
5. Return the results as structured data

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

- If Google returns a CAPTCHA or 429 status, return a clear error message indicating rate limiting
- If the HTML structure changes and parsing fails, return an error with the raw status code
- Network errors (DNS, timeout) are surfaced as tool errors

## Search HTML Parsing Strategy

Google search result pages have a known structure. Each organic result typically lives in a container with specific CSS selectors. The parser will:

1. Select result containers using `cheerio`
2. Extract the title from the heading link
3. Extract the URL from the `href` attribute (Google wraps URLs in redirect links — unwrap them)
4. Extract the snippet from the description element

Since Google can change their HTML at any time, the parsing logic is isolated in `search.ts` so it can be updated independently.

## Anti-Bot Considerations

**Initial approach:** Simple HTTP fetch with a realistic User-Agent header. This works well for low-to-moderate query volumes (the typical agent use case).

**If blocking becomes an issue:** The architecture allows swapping in a headless browser (Playwright/Puppeteer) behind the same interface without changing the tool's API. This is a future enhancement, not part of the initial build.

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
│   └── search.ts     # Google search: fetch + parse logic
```

## Installation (for end users)

Users will configure their MCP client to spawn this server. Example for Claude Code's `settings.json`:

```json
{
  "mcpServers": {
    "web-search": {
      "command": "node",
      "args": ["/path/to/web-search-in-mcp/dist/index.js"]
    }
  }
}
```

## Out of Scope

- Page content fetching (`fetch_page`) — may be added later
- Multiple search engine backends — Google only for now
- API key-based Google search — this server uses direct HTML scraping
- Caching of search results
- Proxy support
