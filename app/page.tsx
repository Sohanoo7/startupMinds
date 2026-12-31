import Link from "next/link";
import { Brand } from "@/components/common/brand";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Building2, Check, FileText,
  FolderLock, LayoutDashboard, Network, ScanSearch, ShieldCheck,
} from "lucide-react";

const workflows = [
  { icon: FileText, title: "Build a stronger pitch", detail: "Turn your traction, market research and fundraising plans into a structured pitch. Get reviewer feedback and revisit earlier versions." },
  { icon: ScanSearch, title: "Find a thesis fit", detail: "Search published startups by sector and stage, then use investment preferences to surface relevant opportunities." },
  { icon: FolderLock, title: "Keep diligence together", detail: "Move an accepted introduction into a private conversation or deal room to coordinate notes, documents and milestones." },
];

const pipeline = [
  { name: "Gridleaf Energy", initials: "GE", category: "CleanTech · Seed", status: "Ready for review" },
  { name: "LedgerLane", initials: "LL", category: "FinTech · Pre-seed", status: "Investor interest" },
  { name: "Caremesh", initials: "CM", category: "HealthTech · Seed", status: "In diligence" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3 focus:text-card-foreground">Skip to content</a>
      <header className="border-b border-white/10 bg-brand-forest text-white">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Brand />
          <nav aria-label="Main navigation" className="hidden gap-8 text-sm font-medium text-brand-mint md:flex">
            <a className="hover:text-white" href="#workflows">Workflows</a>
            <a className="hover:text-white" href="#roles">Who it’s for</a>
          </nav>
          <Link href="/login" className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-medium hover:bg-white/10">
            Sign in <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="overflow-hidden bg-brand-forest text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.04fr_1fr] lg:px-12 lg:py-24">
            <div>
              <p className="mb-6 flex items-center gap-3 text-xs font-semibold tracking-[0.17em] text-brand-lime uppercase">
                <span className="h-px w-7 bg-brand-lime" /> The fundraising workspace
              </p>
              <h1 className="max-w-2xl text-[clamp(3rem,7.7vw,6.3rem)] leading-[0.98] font-semibold tracking-[-0.075em]">
                From first pitch to <span className="text-brand-lime">due diligence.</span>
              </h1>
              <p className="mt-7 max-w-lg text-base leading-relaxed text-brand-mint sm:text-lg">
                Build your pitch, find the right founders or investors, and keep diligence in one workspace.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/register?role=founder" className="inline-flex items-center gap-2 rounded-full bg-brand-lime px-5 py-3 text-sm font-bold text-brand-ink hover:bg-brand-lime/90">
                  Start as a founder <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/register?role=investor" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-semibold hover:bg-white/10">
                  Join as an investor <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <Link href="/demo" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-lime underline underline-offset-4 hover:no-underline">
                Explore the demo <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <figure className="relative min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-background text-foreground shadow-2xl shadow-black/30 sm:rounded-[1.75rem]">
              <div className="flex items-center justify-between border-b border-border px-4 py-4 text-xs font-semibold text-muted-foreground sm:px-6">
                <span className="inline-flex items-center gap-2"><LayoutDashboard className="size-4" aria-hidden="true" /> Investor workspace</span>
                <figcaption className="rounded-full bg-muted px-2.5 py-1">Sample data</figcaption>
              </div>
              <div className="p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs font-medium text-muted-foreground">Portfolio pipeline</p><p className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Deal flow</p></div>
                  <span className="hidden rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground sm:inline-flex">Early stage</span>
                </div>
                <div className="mt-5 space-y-2.5">
                  {pipeline.map(({ name, initials, category, status }) => (
                    <div key={name} className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5 sm:gap-3 sm:p-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-xs font-bold text-accent-foreground">{initials}</span>
                      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{name}</p><p className="text-xs text-muted-foreground">{category}</p></div>
                      <span className="max-w-24 rounded-md bg-muted px-2 py-1 text-right text-[10px] font-semibold text-muted-foreground sm:max-w-none sm:text-xs">{status}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4" aria-hidden="true" /> Verified account</span>
                  <span className="inline-flex items-center gap-1.5"><BarChart3 className="size-4" aria-hidden="true" /> Stage and sector filters</span>
                </div>
              </div>
            </figure>
          </div>
        </section>

        <section id="workflows" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.045em] sm:text-5xl">One workspace for each stage of the raise</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {workflows.map(({ icon: Icon, title, detail }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-6 sm:p-7">
                <Icon className="mb-6 size-6 text-primary" aria-hidden="true" />
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="roles" className="scroll-mt-6 border-y border-border bg-muted">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
            <h2 className="text-3xl font-semibold tracking-[-0.045em] sm:text-5xl">Choose your workspace</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { role: "founder", label: "For founders", icon: Building2, steps: ["Publish your startup profile", "Submit a pitch for review", "Manage introductions and diligence"] },
                { role: "investor", label: "For investors", icon: Network, steps: ["Complete investor verification", "Discover and shortlist opportunities", "Track deals from introduction to diligence"] },
              ].map(({ role, label, icon: Icon, steps }) => (
                <Link key={role} href={`/register?role=${role}`} className="group relative block rounded-2xl border border-border bg-card p-6 hover:border-primary/50 sm:p-8">
                  <Icon className="mb-4 size-6 text-primary" aria-hidden="true" />
                  <ArrowDownRight className="absolute top-7 right-7 size-5 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  <h3 className="text-xl font-semibold">{label}</h3>
                  <ul className="mt-4 space-y-2">
                    {steps.map((step) => <li key={step} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="size-4 shrink-0 text-primary" aria-hidden="true" />{step}</li>)}
                  </ul>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-7 text-sm sm:px-8 lg:px-12">
        <span className="font-semibold">StartupMinds</span>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
          <Link href="/demo" className="hover:underline">Demo workspace</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/login" className="hover:underline">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
