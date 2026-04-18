import * as cheerio from "cheerio";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

function unwrapDuckDuckGoUrl(href: string): string {
  try {
    const parsed = new URL(href, "https://duckduckgo.com");
    const uddg = parsed.searchParams.get("uddg");
    return uddg ?? href;
  } catch {
    return href;
  }
}

export function parseSearchResults(html: string): SearchResult[] {
  const $ = cheerio.load(html);
  const results: SearchResult[] = [];

  $(".result:not(.result--ad)").each((_index, element) => {
    const linkEl = $(element).find(".result__a");
    const title = linkEl.text().trim();
    const url = unwrapDuckDuckGoUrl(linkEl.attr("href") ?? "");
    const snippet = $(element).find(".result__snippet").text().trim();

    if (title && url && url.startsWith("http")) {
      results.push({ title, url, snippet });
    }
  });

  return results;
}

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function webSearch(
  query: string,
  numResults: number = 10
): Promise<SearchResult[]> {
  const params = new URLSearchParams({ q: query });

  const url = `https://html.duckduckgo.com/html/?${params.toString()}`;

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Search failed: ${response.status} ${response.statusText}`
    );
  }

  const html = await response.text();
  return parseSearchResults(html).slice(0, numResults);
}
