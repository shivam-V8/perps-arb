import { afterEach, describe, expect, it } from "vitest";
import { scrapePostingText } from "./posting-text";

const prev = process.env.FIRECRAWL_API_KEY;
afterEach(() => {
  process.env.FIRECRAWL_API_KEY = prev;
});

describe("scrapePostingText", () => {
  it("returns the page markdown", async () => {
    process.env.FIRECRAWL_API_KEY = "test";
    const fetchImpl = (async () => new Response(JSON.stringify({ success: true, data: { markdown: "# Job\nDo things" } }))) as unknown as typeof fetch;
    expect(await scrapePostingText("https://jobs.example.com/1", { fetchImpl })).toBe("# Job\nDo things");
  });

  it("gives up quietly on errors, non-https URLs or no key", async () => {
    process.env.FIRECRAWL_API_KEY = "test";
    const failing = (async () => new Response("nope", { status: 500 })) as unknown as typeof fetch;
    expect(await scrapePostingText("https://jobs.example.com/1", { fetchImpl: failing })).toBeNull();
    expect(await scrapePostingText("http://jobs.example.com/1", { fetchImpl: failing })).toBeNull();
    delete process.env.FIRECRAWL_API_KEY;
    expect(await scrapePostingText("https://jobs.example.com/1", { fetchImpl: failing })).toBeNull();
  });
});
