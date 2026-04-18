# Web Search MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TypeScript MCP server that exposes a `web_search` tool for scraping Google search results.

**Architecture:** Single MCP server process over stdio transport. One tool (`web_search`) accepts a query string, fetches Google's search page via HTTP, parses the HTML with cheerio, and returns structured results (title, url, snippet). Search logic is isolated in `search.ts`, server wiring in `index.ts`.

**Tech Stack:** TypeScript, @modelcontextprotocol/sdk, cheerio, vitest (testing)

---

## File Structure

```
web-search-in-mcp/
├── package.json          # Project metadata, scripts, dependencies
├── tsconfig.json         # TypeScript config
├── src/
│   ├── index.ts          # MCP server setup, tool registration, stdio transport
│   └── search.ts         # googleSearch() function: fetch + parse
├── tests/
│   └── search.test.ts    # Unit tests for search parsing
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`

- [ ] **Step 1: Initialize package.json**

```json
{
  "name": "web-search-in-mcp",
  "version": "1.0.0",
  "description": "MCP server providing a web_search tool that scrapes Google search results",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "license": "MIT"
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Install dependencies**

Run:
```bash
npm install @modelcontextprotocol/sdk cheerio
npm install -D typescript vitest @types/node
```

Expected: `node_modules/` created, `package-lock.json` generated, no errors.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json tsconfig.json
git commit -m "chore: scaffold project with dependencies"
```

---

### Task 2: Search Parsing Logic (TDD)

**Files:**
- Create: `src/search.ts`
- Create: `tests/search.test.ts`

This task implements the core logic: parsing Google search result HTML into structured data. We test against a static HTML fixture so tests don't hit Google.

- [ ] **Step 1: Write the failing test with an HTML fixture**

Create `tests/search.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { parseSearchResults } from "../src/search.js";

const MOCK_GOOGLE_HTML = `
<html>
<body>
  <div id="search">
    <div class="g">
      <div class="yuRUbf"><a href="https://example.com/page1"><h3>Example Page One</h3></a></div>
      <div class="VwiC3b">This is the snippet for the first result.</div>
    </div>
    <div class="g">
      <div class="yuRUbf"><a href="https://example.com/page2"><h3>Example Page Two</h3></a></div>
      <div class="VwiC3b">This is the snippet for the second result.</div>
    </div>
  </div>
</body>
</html>
`;

describe("parseSearchResults", () => {
  it("extracts title, url, and snippet from Google HTML", () => {
    const results = parseSearchResults(MOCK_GOOGLE_HTML);
    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      title: "Example Page One",
      url: "https://example.com/page1",
      snippet: "This is the snippet for the first result.",
    });
    expect(results[1]).toEqual({
      title: "Example Page Two",
      url: "https://example.com/page2",
      snippet: "This is the snippet for the second result.",
    });
  });

  it("returns empty array for HTML with no results", () => {
    const results = parseSearchResults("<html><body></body></html>");
    expect(results).toEqual([]);
  });

  it("skips results with missing title or url", () => {
    const html = `
    <html><body><div id="search">
      <div class="g">
        <div class="yuRUbf"><a href=""><h3></h3></a></div>
        <div class="VwiC3b">Snippet but no title or url</div>
      </div>
      <div class="g">
        <div class="yuRUbf"><a href="https://valid.com"><h3>Valid</h3></a></div>
        <div class="VwiC3b">Good result</div>
      </div>
    </div></body></html>`;
    const results = parseSearchResults(html);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Valid");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/search.test.ts`

Expected: FAIL — `parseSearchResults` is not exported / doesn't exist.

- [ ] **Step 3: Implement parseSearchResults**

Create `src/search.ts`:

```typescript
import * as cheerio from "cheerio";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export function parseSearchResults(html: string): SearchResult[] {
  const $ = cheerio.load(html);
  const results: SearchResult[] = [];

  $("div.g").each((_index, element) => {
    const linkEl = $(element).find("div.yuRUbf a");
    const title = linkEl.find("h3").text().trim();
    const url = linkEl.attr("href") ?? "";
    const snippet = $(element).find("div.VwiC3b").text().trim();

    if (title && url) {
      results.push({ title, url, snippet });
    }
  });

  return results;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/search.test.ts`

Expected: 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/search.ts tests/search.test.ts
git commit -m "feat: add Google search HTML parser with tests"
```

---

### Task 3: Google Fetch Function (TDD)

**Files:**
- Modify: `src/search.ts`
- Modify: `tests/search.test.ts`

Add the `googleSearch()` function that fetches Google and calls `parseSearchResults`. Test it by mocking `fetch`.

- [ ] **Step 1: Write the failing test**

Append to `tests/search.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parseSearchResults, googleSearch } from "../src/search.js";

// ... existing tests ...

describe("googleSearch", () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches Google with encoded query and returns parsed results", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () => MOCK_GOOGLE_HTML,
    });

    const results = await googleSearch("test query");

    expect(mockFetch).toHaveBeenCalledOnce();
    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("google.com/search");
    expect(calledUrl).toContain("q=test+query");
    expect(results).toHaveLength(2);
    expect(results[0].title).toBe("Example Page One");
  });

  it("passes num_results as num parameter", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () => MOCK_GOOGLE_HTML,
    });

    await googleSearch("test", 5);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("num=5");
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
    });

    await expect(googleSearch("test")).rejects.toThrow("Google search failed: 429 Too Many Requests");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/search.test.ts`

Expected: FAIL — `googleSearch` is not exported.

- [ ] **Step 3: Implement googleSearch**

Add to `src/search.ts` (after the existing code):

```typescript
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function googleSearch(
  query: string,
  numResults: number = 10
): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    q: query,
    num: String(numResults),
  });

  const url = `https://www.google.com/search?${params.toString()}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Google search failed: ${response.status} ${response.statusText}`
    );
  }

  const html = await response.text();
  return parseSearchResults(html);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/search.test.ts`

Expected: All 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/search.ts tests/search.test.ts
git commit -m "feat: add googleSearch function with fetch and error handling"
```

---

### Task 4: MCP Server Wiring

**Files:**
- Create: `src/index.ts`

This task wires the `googleSearch` function into the MCP server as a tool.

- [ ] **Step 1: Create the MCP server**

Create `src/index.ts`:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { googleSearch } from "./search.js";

const server = new McpServer({
  name: "web-search",
  version: "1.0.0",
});

server.tool(
  "web_search",
  "Search Google and return structured results (title, URL, snippet) for a given query.",
  {
    query: z.string().describe("The search query to look up on Google"),
    num_results: z
      .number()
      .min(1)
      .max(20)
      .default(10)
      .describe("Number of results to return (1-20, default 10)"),
  },
  async ({ query, num_results }) => {
    try {
      const results = await googleSearch(query, num_results);

      if (results.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: "No results found for the given query.",
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [{ type: "text" as const, text: `Search error: ${message}` }],
        isError: true,
      };
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
```

Note: `zod` is bundled with `@modelcontextprotocol/sdk`, no extra install needed.

- [ ] **Step 2: Build the project**

Run: `npm run build`

Expected: `dist/` directory created with `index.js` and `search.js`. No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add src/index.ts
git commit -m "feat: wire up MCP server with web_search tool"
```

---

### Task 5: Build Verification & Smoke Test

**Files:** None created — this is a verification task.

- [ ] **Step 1: Run full test suite**

Run: `npm test`

Expected: All tests pass.

- [ ] **Step 2: Build clean**

Run: `rm -rf dist && npm run build`

Expected: Clean build, no errors.

- [ ] **Step 3: Smoke test the MCP server**

Run the server and send it a JSON-RPC `tools/list` request to verify it starts and registers the tool:

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | node dist/index.js 2>/dev/null | head -1
```

Expected: JSON response containing `"serverInfo"` with name `"web-search"`.

- [ ] **Step 4: Add .gitignore and commit**

Create `.gitignore`:
```
node_modules/
dist/
```

```bash
git add .gitignore
git commit -m "chore: add .gitignore"
```

---

### Task 6: README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

Create `README.md`:

````markdown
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
````

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with setup and usage instructions"
```
