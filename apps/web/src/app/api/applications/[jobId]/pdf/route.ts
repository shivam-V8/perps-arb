import { renderResumePdf, resumeFileName } from "@/lib/resume-pdf";
import { getApplication, getOwnCandidate, getOwnJob } from "@/server/data";
import { currentViewer } from "@/server/session";

export const runtime = "nodejs";

/** The tailored résumé for one job as a downloadable PDF. */
export async function GET(_req: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const viewer = await currentViewer();
  if (viewer?.role !== "candidate") return new Response("Not allowed.", { status: 403 });
  const { jobId } = await params;
  const [app, job, cand] = await Promise.all([getApplication(viewer.id, jobId), getOwnJob(viewer.id, jobId), getOwnCandidate(viewer.id)]);
  if (!app || !job || !cand) return new Response("Not found.", { status: 404 });

  const pdf = await renderResumePdf(app.resume, { name: cand.full_name || "Your name", email: cand.email, location: cand.location, linkedin: cand.linkedin_url });
  const file = resumeFileName(cand.full_name, job.company);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${file}"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "cache-control": "private, no-store",
    },
  });
}
