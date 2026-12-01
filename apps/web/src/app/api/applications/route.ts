import { NextResponse } from "next/server";
import { draftApplyKit } from "@/lib/ai/apply-kit";
import { aiEnabled } from "@/lib/ai/claude";
import { fullPostingText } from "@/lib/jobs/posting-text";
import {
  getApplication,
  getJobDescription,
  getOwnCandidate,
  getOwnJob,
  hasFullAccess,
  QUOTAS,
  quotaRetryAfterMins,
  refundQuota,
  saveApplication,
  setJobDescription,
  takeQuota,
} from "@/server/data";
import { currentViewer } from "@/server/session";

export const maxDuration = 120;

/**
 * Builds the application kit for one of the viewer's jobs: résumé tailored to the
 * posting, cover note and common answers. An existing kit comes back as is.
 * Free plan: one new kit a week; Pro: unlimited.
 */
export async function POST(req: Request) {
  const viewer = await currentViewer();
  if (viewer?.role !== "candidate") return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { jobId?: unknown } | null;
  const jobId = typeof body?.jobId === "string" ? body.jobId : "";
  const [job, cand] = await Promise.all([getOwnJob(viewer.id, jobId), getOwnCandidate(viewer.id)]);
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  if (!cand) return NextResponse.json({ error: "Add your résumé first." }, { status: 400 });
  if (job.locked) return NextResponse.json({ error: "Unlock this job first.", paywall: true }, { status: 402 });

  const existing = await getApplication(viewer.id, job.id);
  if (existing) return NextResponse.json({ application: existing });
  if (!aiEnabled()) return NextResponse.json({ error: "AI is not configured on this server." }, { status: 503 });

  const pro = await hasFullAccess(viewer.id);
  if (!pro) {
    const { limit, windowMins } = QUOTAS.applyKitFree;
    if (!(await takeQuota(viewer.id, "applyKitFree", limit, windowMins))) {
      const days = Math.max(1, Math.ceil((await quotaRetryAfterMins(viewer.id, "applyKitFree", windowMins)) / (60 * 24)));
      return NextResponse.json(
        { error: `You've used this week's free application kit. Next one in ${days} day${days === 1 ? "" : "s"}, or go Pro for unlimited kits.`, paywall: true },
        { status: 402 },
      );
    }
  }
  const { limit, windowMins } = QUOTAS.applyKit;
  if (!(await takeQuota(viewer.id, "applyKit", limit, windowMins))) {
    if (!pro) await refundQuota(viewer.id, "applyKitFree");
    return NextResponse.json({ error: "You've built a lot of kits this hour. Try again a bit later." }, { status: 429 });
  }

  let text = await getJobDescription(viewer.id, job.id);
  if (!text) {
    text = await fullPostingText(job);
    await setJobDescription(viewer.id, job.id, text);
  }
  const kit = await draftApplyKit(job, text, cand);
  if (!kit) {
    // our failure: don't charge it
    await refundQuota(viewer.id, "applyKit");
    if (!pro) await refundQuota(viewer.id, "applyKitFree");
    return NextResponse.json({ error: "Couldn't build the kit right now. Try again in a minute." }, { status: 502 });
  }
  const application = await saveApplication(viewer.id, job.id, kit);
  return NextResponse.json({ application });
}
