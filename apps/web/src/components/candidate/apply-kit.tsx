"use client";

import { Check, Copy, Download, ExternalLink, FileText, Loader2, Lock, Save, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PaywallDialog } from "@/components/billing/paywall";
import { CompanyLogo } from "@/components/profile/company-logo";
import { MatchRing } from "@/components/profile/match-ring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { APPLICATION_STATUSES, type ApplicationStatus, STATUS_LABEL, STATUS_TONE } from "@/lib/application-status";
import { companyDomainFor } from "@/lib/company-logo";
import type { Entitlement, JobPosting } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Application } from "@/server/data";

const STEPS = ["Reading the posting…", "Matching it to your experience…", "Tailoring your résumé…", "Writing your cover note…", "Answering common questions…"];

async function patch(jobId: string, body: object): Promise<Application | null> {
  const res = await fetch(`/api/applications/${jobId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  const json = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) {
    toast.error(json.error ?? "Couldn't save. Try again.");
    return null;
  }
  return json.application as Application;
}

function copy(text: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success("Copied"),
    () => toast.error("Couldn't copy"),
  );
}

/** One job's application: build the kit, edit it, download the résumé, apply, and track where it stands. */
export function ApplyKit({
  job,
  initial,
  entitlement,
  billingOpen,
}: {
  job: JobPosting;
  initial: Application | null;
  entitlement: Entitlement;
  billingOpen: boolean;
}) {
  const [app, setApp] = useState(initial);
  const [building, setBuilding] = useState(false);
  const [step, setStep] = useState(0);
  const [paywall, setPaywall] = useState<{ open: boolean; reason?: string }>({ open: false });
  const [askApplied, setAskApplied] = useState(false);

  useEffect(() => {
    if (!building) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, [building]);

  async function build() {
    setBuilding(true);
    setStep(0);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: job.id }),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setBuilding(false);
    if (res?.ok) return setApp(json.application);
    if (json.paywall) return setPaywall({ open: true, reason: json.error });
    toast.error(json.error ?? "Couldn't build the kit. Try again.");
  }

  async function setStatus(status: ApplicationStatus) {
    const next = await patch(job.id, { status });
    if (next) setApp(next);
  }

  return (
    <>
      <header className="mt-4 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-soft">
        <div className="flex items-start gap-4">
          <CompanyLogo name={job.company} domain={companyDomainFor(job)} size="md" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl leading-tight font-semibold">{job.title}</h1>
            <p className="text-sm text-foreground/70">
              {job.company} · {job.location || "Location n/a"}
            </p>
          </div>
          <MatchRing score={job.score} size={44} />
        </div>

        {job.locked ? (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-surface-2 p-3 text-sm text-muted-foreground">
            <Lock className="size-4" /> Unlock this job on the{" "}
            <Link href="/jobs" className="underline underline-offset-4">
              Jobs
            </Link>{" "}
            page to prepare an application.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                className="rounded-full"
                onClick={() => {
                  window.open(job.url, "_blank", "noopener,noreferrer");
                  if (app && app.status === "kit_ready") setAskApplied(true);
                }}
              >
                Apply on {job.company || "the company site"} <ExternalLink />
              </Button>
              {app && (
                <Button asChild variant="outline" className="rounded-full border-black/10">
                  <a href={`/api/applications/${job.id}/pdf`}>
                    <Download /> Résumé PDF
                  </a>
                </Button>
              )}
            </div>
            {askApplied && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-brand-wash p-3 text-sm">
                <span className="text-foreground/80">Did you submit the application?</span>
                <Button
                  size="sm"
                  className="rounded-full"
                  onClick={async () => {
                    setAskApplied(false);
                    await setStatus("applied");
                  }}
                >
                  <Check /> Yes, mark as applied
                </Button>
                <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setAskApplied(false)}>
                  Not yet
                </Button>
              </div>
            )}
            {app && (
              <div className="mt-4 border-t border-black/[0.06] pt-4">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</p>
                <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Application status">
                  {APPLICATION_STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={app.status === s}
                      onClick={() => app.status !== s && setStatus(s)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-semibold transition",
                        app.status === s ? cn(STATUS_TONE[s], "ring-2 ring-current/20") : "bg-white text-muted-foreground ring-1 ring-black/10 hover:text-foreground",
                      )}
                    >
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </header>

      {!job.locked && !app && (
        <section className="mt-4 rounded-3xl border border-black/[0.06] bg-white p-6 text-center shadow-soft">
          <FileText className="mx-auto size-8 text-brand" />
          <h2 className="mt-3 font-display text-lg font-semibold">Build your application kit</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            We read this posting and tailor your résumé to it, write a cover note, and draft answers to common application questions. Built only from your profile: nothing is invented, and you can edit everything.
          </p>
          <Button onClick={build} disabled={building} size="lg" className="mt-5 rounded-full">
            {building ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {building ? STEPS[step] : "Build my application kit"}
          </Button>
          {entitlement.plan !== "pro" && <p className="mt-3 text-xs text-muted-foreground">Free plan: 1 kit a week. Pro (coming soon): unlimited.</p>}
        </section>
      )}

      {app && <KitEditor key={app.updatedAt} jobId={job.id} app={app} onSaved={setApp} />}

      <PaywallDialog
        open={paywall.open}
        onOpenChange={(open) => setPaywall((p) => ({ ...p, open }))}
        reason={paywall.reason}
        email={entitlement.email}
        billingOpen={billingOpen}
        source="apply-kit"
      />
    </>
  );
}

function KitEditor({ jobId, app, onSaved }: { jobId: string; app: Application; onSaved: (a: Application) => void }) {
  const [resume, setResume] = useState(app.resume);
  const [skills, setSkills] = useState(app.resume.skills.join(", "));
  const [coverNote, setCoverNote] = useState(app.coverNote);
  const [answers, setAnswers] = useState(app.answers);
  const [saving, setSaving] = useState(false);

  const current = {
    ...resume,
    skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
    experience: resume.experience.map((e) => ({ ...e, highlights: e.highlights.map((h) => h.trim()).filter(Boolean) })),
  };
  const dirty = JSON.stringify(current) !== JSON.stringify(app.resume) || coverNote !== app.coverNote || JSON.stringify(answers) !== JSON.stringify(app.answers);

  async function save() {
    setSaving(true);
    const next = await patch(jobId, { resume: current, coverNote, answers });
    setSaving(false);
    if (next) {
      toast.success("Saved");
      onSaved(next);
    }
  }

  const setHighlights = (i: number, text: string) =>
    setResume((r) => ({ ...r, experience: r.experience.map((e, j) => (j === i ? { ...e, highlights: text.split("\n") } : e)) }));

  return (
    <section className="mt-4">
      <Tabs defaultValue="resume">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="resume">Résumé</TabsTrigger>
            <TabsTrigger value="cover">Cover note</TabsTrigger>
            <TabsTrigger value="answers">Answers</TabsTrigger>
          </TabsList>
          <Button onClick={save} disabled={!dirty || saving} size="sm" className="rounded-full">
            {saving ? <Loader2 className="animate-spin" /> : <Save />} {dirty ? "Save changes" : "Saved"}
          </Button>
        </div>

        <TabsContent value="resume" className="mt-3 space-y-3">
          {app.changes.length > 0 && (
            <div className="rounded-3xl bg-brand-wash p-5">
              <p className="text-sm font-semibold text-brand">What we tailored for this job</p>
              <ul className="mt-2 space-y-2 text-sm">
                {app.changes.map((c, i) => (
                  <li key={i} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={2.5} />
                    <span>
                      <span className="font-medium">{c.what}</span> <span className="text-foreground/65">{c.why}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="space-y-4 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-soft">
            <Field label="Headline">
              <Input value={resume.headline} onChange={(e) => setResume({ ...resume, headline: e.target.value })} maxLength={120} />
            </Field>
            <Field label="Summary">
              <Textarea value={resume.summary} onChange={(e) => setResume({ ...resume, summary: e.target.value })} rows={4} maxLength={1200} />
            </Field>
            <Field label="Skills (comma-separated, most relevant first)">
              <Textarea value={skills} onChange={(e) => setSkills(e.target.value)} rows={2} />
            </Field>
            {resume.experience.map((e, i) => (
              <Field key={i} label={`${e.title} · ${e.company} · ${[e.start, e.end].filter(Boolean).join("–")}`} hint="One bullet per line">
                <Textarea value={e.highlights.join("\n")} onChange={(ev) => setHighlights(i, ev.target.value)} rows={Math.max(3, e.highlights.length + 1)} />
              </Field>
            ))}
            {resume.education.length > 0 && (
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Education</p>
                <ul className="mt-1 text-sm text-foreground/80">
                  {resume.education.map((ed, i) => (
                    <li key={i}>{ed}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Roles, dates and education come from your profile. To change them, edit your{" "}
              <Link href="/profile" className="underline underline-offset-4">
                profile
              </Link>
              .
            </p>
          </div>
          {dirty && <p className="text-xs text-muted-foreground">Save your changes before downloading the PDF.</p>}
        </TabsContent>

        <TabsContent value="cover" className="mt-3">
          <div className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-soft">
            <Textarea value={coverNote} onChange={(e) => setCoverNote(e.target.value)} rows={12} className="resize-y" maxLength={5000} />
            <div className="mt-3 flex justify-end">
              <Button variant="outline" size="sm" className="rounded-full border-black/10" onClick={() => copy(coverNote)} disabled={!coverNote}>
                <Copy /> Copy
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="answers" className="mt-3 space-y-3">
          {answers.map((a, i) => (
            <div key={i} className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold">{a.question}</p>
                {!a.answer.trim() && <span className="shrink-0 rounded-full bg-[#fbf5d9] px-2 py-0.5 text-xs font-semibold text-[#7a5d00]">Fill this in</span>}
              </div>
              <Textarea
                value={a.answer}
                onChange={(e) => setAnswers((l) => l.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
                rows={4}
                className="mt-2"
                placeholder="Only you know this one: add your answer."
                maxLength={3000}
              />
              <div className="mt-2 flex justify-end">
                <Button variant="ghost" size="sm" className="rounded-full" onClick={() => copy(a.answer)} disabled={!a.answer.trim()}>
                  <Copy /> Copy
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <span className="min-w-0 truncate">{label}</span>
        {hint && <span className="shrink-0 font-normal tracking-normal normal-case">{hint}</span>}
      </span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}
