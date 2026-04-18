import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parseSearchResults, webSearch } from "../src/search.js";

const MOCK_DDG_HTML = `
<html>
<body>
  <div id="links" class="results">
    <div class="result results_links results_links_deep web-result">
      <div class="links_main links_deep result__body">
        <h2 class="result__title">
          <a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fpage1&rut=abc123">Example Page One</a>
        </h2>
        <a class="result__snippet" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fpage1&rut=abc123">This is the snippet for the first result.</a>
      </div>
    </div>
    <div class="result results_links results_links_deep web-result">
      <div class="links_main links_deep result__body">
        <h2 class="result__title">
          <a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fpage2&rut=def456">Example Page Two</a>
        </h2>
        <a class="result__snippet" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Fpage2&rut=def456">This is the snippet for the second result.</a>
      </div>
    </div>
  </div>
</body>
</html>
`;

describe("parseSearchResults", () => {
  it("extracts title, url, and snippet from DuckDuckGo HTML", () => {
    const results = parseSearchResults(MOCK_DDG_HTML);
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

  it("unwraps DuckDuckGo redirect URLs", () => {
    const html = `
    <html><body>
      <div class="result results_links results_links_deep web-result">
        <h2 class="result__title">
          <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2Freal&rut=xxx">Wrapped URL</a>
        </h2>
        <a class="result__snippet" href="#">Result with redirect URL</a>
      </div>
    </body></html>`;
    const results = parseSearchResults(html);
    expect(results[0].url).toBe("https://example.com/real");
  });

  it("skips ad results", () => {
    const html = `
    <html><body>
      <div class="result results_links results_links_deep result--ad">
        <h2 class="result__title">
          <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fad.com&rut=xxx">Ad Result</a>
        </h2>
        <a class="result__snippet" href="#">Ad snippet</a>
      </div>
      <div class="result results_links results_links_deep web-result">
        <h2 class="result__title">
          <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Forganic.com&rut=xxx">Organic Result</a>
        </h2>
        <a class="result__snippet" href="#">Organic snippet</a>
      </div>
    </body></html>`;
    const results = parseSearchResults(html);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Organic Result");
  });

  it("skips results with a title but no url", () => {
    const html = `<html><body>
      <div class="result web-result">
        <h2 class="result__title"><a class="result__a" href="">Title Only</a></h2>
        <a class="result__snippet" href="#">snippet</a>
      </div>
    </body></html>`;
    expect(parseSearchResults(html)).toHaveLength(0);
  });

  it("skips results with a url but no title", () => {
    const html = `<html><body>
      <div class="result web-result">
        <h2 class="result__title"><a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com&rut=xxx"></a></h2>
        <a class="result__snippet" href="#">snippet</a>
      </div>
    </body></html>`;
    expect(parseSearchResults(html)).toHaveLength(0);
  });

  it("skips results with missing title and url", () => {
    const html = `
    <html><body>
      <div class="result web-result">
        <h2 class="result__title"><a class="result__a" href=""></a></h2>
        <a class="result__snippet" href="#">Snippet but no title or url</a>
      </div>
      <div class="result web-result">
        <h2 class="result__title">
          <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fvalid.com&rut=xxx">Valid</a>
        </h2>
        <a class="result__snippet" href="#">Good result</a>
      </div>
    </body></html>`;
    const results = parseSearchResults(html);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Valid");
  });
});

describe("webSearch", () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    mockFetch.mockClear();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches DuckDuckGo with encoded query and returns parsed results", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () => MOCK_DDG_HTML,
    });

    const results = await webSearch("test query");

    expect(mockFetch).toHaveBeenCalledOnce();
    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("html.duckduckgo.com/html/");
    expect(calledUrl).toContain("q=test+query");
    expect(results).toHaveLength(2);
    expect(results[0].title).toBe("Example Page One");
  });

  it("limits results to num_results", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () => MOCK_DDG_HTML,
    });

    const results = await webSearch("test", 1);
    expect(results).toHaveLength(1);
  });

  it("throws on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
    });

    await expect(webSearch("test")).rejects.toThrow("Search failed: 429 Too Many Requests");
  });
});
