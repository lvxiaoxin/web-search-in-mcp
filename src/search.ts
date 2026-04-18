import * as cheerio from "cheerio";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

function unwrapGoogleUrl(href: string): string {
  try {
    const parsed = new URL(href, "https://www.google.com");
    const q = parsed.searchParams.get("q");
    return q ?? href;
  } catch {
    return href;
  }
}

export function parseSearchResults(html: string): SearchResult[] {
  const $ = cheerio.load(html);
  const results: SearchResult[] = [];

  $("div.g").each((_index, element) => {
    const linkEl = $(element).find("div.yuRUbf a");
    const title = linkEl.find("h3").text().trim();
    const url = unwrapGoogleUrl(linkEl.attr("href") ?? "");
    const snippet = $(element).find("div.VwiC3b").text().trim();

    if (title && url && url.startsWith("http")) {
      results.push({ title, url, snippet });
    }
  });

  return results;
}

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
    signal: AbortSignal.timeout(10_000),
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
