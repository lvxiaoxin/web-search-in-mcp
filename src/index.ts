#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { googleSearch } from "./search.js";

const server = new McpServer({
  name: "web-search",
  version: "1.0.0",
});

server.registerTool(
  "web_search",
  {
    description:
      "Search Google and return structured results (title, URL, snippet) for a given query.",
    inputSchema: {
      query: z.string().describe("The search query to look up on Google"),
      num_results: z
        .number()
        .min(1)
        .max(20)
        .default(10)
        .describe("Number of results to return (1-20, default 10)"),
    },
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
