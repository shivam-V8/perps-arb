import { NextResponse } from "next/server";
import { joinWaitlist, normEmail, QUOTAS, takeQuota, validEmail } from "@/server/data";
import { currentViewer } from "@/server/session";

/** Join the paid-plan waitlist (used while payments aren't open). Sends nothing and creates no account. */
export async function POST(req: Request) {
  const viewer = await currentViewer();
  if (!viewer) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { email?: unknown; plan?: unknown; source?: unknown } | null;
  const email = typeof body?.email === "string" ? normEmail(body.email) : "";
  if (!validEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const plan = body?.plan === "pack" ? "pack" : "pro";
  const source = typeof body?.source === "string" ? body.source : "";
  // a browser without a users row yet can't hold quota rows; the email key still dedupes
  if (viewer.role && !(await takeQuota(viewer.id, "waitlist", QUOTAS.waitlist.limit, QUOTAS.waitlist.windowMins))) {
    return NextResponse.json({ error: "Too many requests. Try again in a while." }, { status: 429 });
  }
  await joinWaitlist(email, viewer.role ? viewer.id : null, plan, source);
  return NextResponse.json({ ok: true });
}
