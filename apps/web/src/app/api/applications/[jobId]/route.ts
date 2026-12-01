import { NextResponse } from "next/server";
import { z } from "zod";
import { APPLICATION_STATUSES } from "@/db/schema";
import { updateApplication } from "@/server/data";
import { currentViewer } from "@/server/session";

const line = z.string().max(400);
const Patch = z
  .object({
    resume: z
      .object({
        headline: z.string().max(120),
        summary: z.string().max(1200),
        skills: z.array(z.string().max(60)).max(30),
        experience: z
          .array(z.object({ title: z.string().max(120), company: z.string().max(120), start: z.string().max(30), end: z.string().max(30), highlights: z.array(line).max(8) }))
          .max(12),
        education: z.array(z.string().max(200)).max(10),
      })
      .optional(),
    coverNote: z.string().max(5000).optional(),
    answers: z.array(z.object({ question: z.string().max(300), answer: z.string().max(3000) })).max(12).optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
  })
  .strict();

/** Saves the viewer's edits to a kit, or moves the application along (applied, interviewing…). */
export async function PATCH(req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const viewer = await currentViewer();
  if (viewer?.role !== "candidate") return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid changes." }, { status: 400 });
  const application = await updateApplication(viewer.id, (await params).jobId, parsed.data);
  if (!application) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ application });
}
