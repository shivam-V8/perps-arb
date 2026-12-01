import { detectBoard, fetchBoard } from "@/lib/jobs/ats";
import { postingKey } from "@/lib/jobs/pipeline";
import type { JobPosting } from "@/lib/types";

/** Enough of a posting to tailor an application to it, without flooding the prompt. */
export const POSTING_TEXT_MAX = 8000;

const SCRAPE = "https://api.firecrawl.dev/v2/scrape";

/** The posting's own text from its company's ATS feed, when the URL is an ATS posting. */
export async function atsPostingText(url: string): Promise<string | null> {
  const board = detectBoard(url);
  const key = postingKey(url);
  if (!board || !key) return null;
  try {
    const postings = await fetchBoard(board);
    const hit = postings.find((p) => postingKey(p.url) === key);
    return hit?.description?.trim() || null;
  } catch {
    return null;
  }
}

/** The posting page as markdown via Firecrawl (the URL came from search results, so it is fetched by Firecrawl, not by us). */
export async function scrapePostingText(url: string, { fetchImpl = fetch, timeoutMs = 30_000 } = {}): Promise<string | null> {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key || !/^https:\/\//.test(url)) return null;
  try {
    const res = await fetchImpl(SCRAPE, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { markdown?: unknown } } | null;
    const md = typeof body?.data?.markdown === "string" ? body.data.markdown : "";
    return md.trim() || null;
  } catch {
    return null;
  }
}

/**
 * The fullest text we can get for a posting: the page itself, else the ATS feed
 * (shorter), else the one-line summary from the search.
 */
export async function fullPostingText(job: Pick<JobPosting, "url" | "summary">): Promise<string> {
  const page = await scrapePostingText(job.url);
  // a page shorter than this is usually a login wall or an error page
  const text = page && page.length > 400 ? page : ((await atsPostingText(job.url)) ?? page ?? job.summary);
  return text.slice(0, POSTING_TEXT_MAX);
}
