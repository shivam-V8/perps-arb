"use client";

import { ExternalLink, FileText, Layers, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { decideJob } from "@/app/actions";
import { hostOf, LiveBadge } from "@/components/cards/job-card";
import { CompanyLogo } from "@/components/profile/company-logo";
import { MatchRing } from "@/components/profile/match-ring";
import { Button } from "@/components/ui/button";
import { type ApplicationStatus, STATUS_LABEL, STATUS_TONE } from "@/lib/application-status";
import { companyDomainFor } from "@/lib/company-logo";
import type { JobPosting } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SavedJobs({ jobs: initial, statuses }: { jobs: JobPosting[]; statuses: Record<string, ApplicationStatus> }) {
  const [jobs, setJobs] = useState(initial);
  const [, start] = useTransition();

  if (jobs.length === 0) {
    return (
      <div className="mt-16 text-center">
        <p className="text-muted-foreground">Nothing saved yet. Swipe right on a job to keep it here.</p>
        <Button asChild className="mt-5 rounded-full">
          <Link href="/jobs">
            <Layers /> Browse jobs
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="mt-8 space-y-3">
      {jobs.map((j) => {
        const status = statuses[j.id];
        return (
          <li key={j.id} className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-soft">
            <div className="flex items-start gap-4">
              <CompanyLogo name={j.company} domain={companyDomainFor(j)} size="md" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-tight font-semibold">{j.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {status && <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>}
                  {j.verified && <LiveBadge ats={j.ats} />}
                </div>
                <p className="mt-1 text-sm text-foreground/70">
                  {j.company} · {j.location || "Location n/a"}
                </p>
                <p className="mt-2 text-sm text-foreground/75">{j.reasons[0]}</p>
                <p className="mt-1 text-xs text-muted-foreground">{j.source || hostOf(j.url)}</p>
              </div>
              <MatchRing score={j.score} size={44} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm" className="rounded-full">
                <Link href={`/saved/${j.id}`}>
                  <FileText /> {status ? "Open application kit" : "Prepare application"}
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-full border-black/10">
                <a href={j.url} target="_blank" rel="noopener noreferrer">
                  View posting <ExternalLink />
                </a>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto rounded-full text-muted-foreground"
                onClick={() => {
                  setJobs((l) => l.filter((x) => x.id !== j.id));
                  start(async () => {
                    await decideJob(j.id, "pass");
                  });
                }}
              >
                <Trash2 /> Remove
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
