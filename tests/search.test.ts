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
