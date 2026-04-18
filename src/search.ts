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
