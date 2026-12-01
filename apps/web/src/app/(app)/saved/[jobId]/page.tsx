import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplyKit } from "@/components/candidate/apply-kit";
import { billingEnabled } from "@/lib/billing/stripe";
import { getApplication, getEntitlement, getOwnCandidate, getOwnJob } from "@/server/data";
import { currentViewer } from "@/server/session";

export const metadata = { title: "Application kit" };

export default async function ApplicationPage({ params }: { params: Promise<{ jobId: string }> }) {
  const viewer = await currentViewer();
  if (viewer?.role !== "candidate") redirect("/roles");
  const { jobId } = await params;
  const [job, application, entitlement, candidate] = await Promise.all([
    getOwnJob(viewer.id, jobId),
    getApplication(viewer.id, jobId),
    getEntitlement(viewer.id),
    getOwnCandidate(viewer.id),
  ]);
  if (!job) notFound();
  if (!candidate) redirect("/onboarding");

  return (
    <div className="mx-auto w-full max-w-3xl pt-6 md:pt-10">
      <Link href="/saved" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Saved jobs
      </Link>
      <ApplyKit job={job} initial={application} entitlement={entitlement} billingOpen={billingEnabled()} />
    </div>
  );
}
