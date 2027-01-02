"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bookmark, Building2, Check, ClipboardList, FileText, Search } from "lucide-react";

import { Brand } from "@/components/common/brand";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { demoProfiles, demoStartups, founderChecklist } from "@/lib/demo/workspace";
import { cn } from "@/lib/utils";

type DemoRole = keyof typeof demoProfiles;
type DemoStartup = (typeof demoStartups)[number];
type CompanyId = DemoStartup["id"];

const workspaceLabels = {
  founder: { title: "Pitch workspace", icon: Building2 },
  investor: { title: "Deal flow", icon: Search },
  reviewer: { title: "Review queue", icon: ClipboardList },
};

const decisions = ["Request changes", "Recommend approval", "Recommend rejection"] as const;

export function DemoWorkspace() {
  const [role, setRole] = useState<DemoRole>("investor");
  const [filter, setFilter] = useState("");
  const [stage, setStage] = useState("");
  const [selected, setSelected] = useState<CompanyId>("gridleaf");
  const [saved, setSaved] = useState<CompanyId[]>([]);
  const [checklist, setChecklist] = useState<number[]>([0, 1]);
  const [decision, setDecision] = useState<(typeof decisions)[number] | null>(null);
  const profile = demoProfiles[role];
  const preview = workspaceLabels[role];

  const companies = demoStartups.filter((company) =>
    (!stage || company.stage === stage) &&
    `${company.name} ${company.sector} ${company.city}`.toLowerCase().includes(filter.trim().toLowerCase())
  );
  const company = role === "investor" ? companies.find((item) => item.id === selected) ?? companies[0] : demoStartups[0];
  const isSaved = company && saved.includes(company.id);

  function toggleSaved(id: CompanyId) {
    setSaved((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-white/15 bg-brand-forest text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Brand />
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className="text-sm font-medium text-brand-mint hover:underline">Exit demo</Link>
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-medium hover:bg-white/10">
              Sign in <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">Recruiter demo</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Sample fundraising workspace</h1>
            <p className="mt-2 max-w-xl text-muted-foreground">Explore the workflow with three fictional accounts. Changes reset when you reload.</p>
          </div>
          <ThemeToggle />
        </div>
        <div className="mt-8 flex flex-wrap gap-2 rounded-xl border bg-card p-2" role="group" aria-label="Demo role">
          {Object.entries(demoProfiles).map(([key, value]) => {
            const currentRole = key as DemoRole;
            const Icon = workspaceLabels[currentRole].icon;
            return (
              <Button key={key} type="button" variant={role === currentRole ? "default" : "ghost"}
                aria-pressed={role === currentRole} onClick={() => setRole(currentRole)}>
                <Icon className="size-4" aria-hidden="true" /> {value.label}
              </Button>
            );
          })}
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="demo-workspace-title">
            <p className="text-sm text-muted-foreground">{profile.name} · {profile.organization}</p>
            <h2 id="demo-workspace-title" className="mt-1 text-2xl font-semibold tracking-tight">{preview.title}</h2>
            {role === "investor" && (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                  <Input id="demo-search" value={filter} onChange={(event) => setFilter(event.target.value)}
                    aria-label="Search sample companies" placeholder="Search companies, sectors, or cities" />
                  <select value={stage} onChange={(event) => setStage(event.target.value)} aria-label="Filter by funding stage"
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm">
                    <option value="">All stages</option>
                    <option value="Pre-seed">Pre-seed</option>
                    <option value="Seed">Seed</option>
                  </select>
                </div>
                <ul className="mt-4 space-y-2" aria-label="Sample companies">
                  {companies.map((item) => (
                    <li key={item.id}>
                      <button type="button" aria-pressed={company?.id === item.id} onClick={() => setSelected(item.id)}
                        className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent",
                          company?.id === item.id && "border-ring/60 bg-secondary")}>
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{item.initials}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{item.name}</span>
                          <span className="block text-sm text-muted-foreground">{item.sector} · {item.stage}</span>
                        </span>
                        {saved.includes(item.id) && <Bookmark className="size-4 shrink-0 fill-current text-primary" aria-label="Saved" />}
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
                {!companies.length && <p role="status" className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">No sample companies match those filters.</p>}
              </>
            )}
            {role === "founder" && (
              <div className="mt-6">
                <p className="font-semibold">Pitch preparation</p>
                <p className="mb-3 text-sm text-muted-foreground" role="status">{checklist.length} of {founderChecklist.length} steps completed</p>
                <ul className="space-y-2">
                  {founderChecklist.map((task, index) => (
                    <li key={task}>
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 text-sm hover:bg-accent">
                        <input type="checkbox" checked={checklist.includes(index)}
                          onChange={() => setChecklist((previous) => previous.includes(index) ? previous.filter((item) => item !== index) : [...previous, index])}
                          className="size-4 accent-primary" />
                        {task}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {role === "reviewer" && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 rounded-xl border bg-secondary p-4">
                  <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div><p className="font-semibold">Gridleaf Energy</p><p className="text-sm text-muted-foreground">Seed pitch · Assigned to you</p></div>
                </div>
                <fieldset className="space-y-2">
                  <legend className="mb-2 font-semibold">Sample recommendation</legend>
                  {decisions.map((option) => (
                    <label key={option} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm hover:bg-accent">
                      <input type="radio" name="demo-decision" checked={decision === option} onChange={() => setDecision(option)} className="size-4 accent-primary" />
                      {option}
                    </label>
                  ))}
                </fieldset>
                {decision && <p role="status" className="flex items-center gap-2 text-sm font-medium text-primary"><Check className="size-4" aria-hidden="true" /> Demo recommendation saved</p>}
              </div>
            )}
          </section>
          <section className="min-w-0 rounded-2xl border bg-card p-5 sm:p-6" aria-label="Sample pitch">
            {company ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">{company.status}</span>
                  {role === "investor" && (
                    <Button type="button" variant="outline" size="sm" aria-pressed={Boolean(isSaved)} onClick={() => toggleSaved(company.id)}>
                      <Bookmark className="size-4" aria-hidden="true" /> {isSaved ? "Shortlisted" : "Shortlist"}
                    </Button>
                  )}
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight">{company.name} pitch</h2>
                <p className="mt-1 text-muted-foreground">{company.tagline}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 text-sm">
                  <div><dt className="text-muted-foreground">Round</dt><dd className="font-semibold">{company.stage}</dd></div>
                  <div><dt className="text-muted-foreground">Target raise</dt><dd className="font-semibold">{company.ask}</dd></div>
                  <div className="col-span-2"><dt className="text-muted-foreground">Traction</dt><dd className="font-semibold">{company.traction}</dd></div>
                </dl>
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{company.pitch}</p>
                <div className="mt-5 border-t pt-4">
                  <h3 className="text-sm font-semibold">Next diligence milestone</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{company.milestone}</p>
                </div>
              </>
            ) : <p className="text-sm text-muted-foreground">Clear your filters to see a sample pitch.</p>}
          </section>
        </div>
      </main>
    </div>
  );
}
