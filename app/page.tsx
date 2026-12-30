import Link from "next/link";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Building2, Check, FileText,
  FolderLock, LayoutDashboard, Network, ScanSearch, ShieldCheck, Zap,
} from "lucide-react";

const workflows = [
  { icon: FileText, title: "Build a stronger pitch", detail: "Turn your traction, market research and fundraising plans into a structured pitch. Get reviewer feedback and revisit earlier versions." },
  { icon: ScanSearch, title: "Find a thesis fit", detail: "Search published startups by sector and stage, then use investment preferences to surface relevant opportunities." },
  { icon: FolderLock, title: "Keep diligence together", detail: "Move an accepted introduction into a private conversation or deal room to coordinate notes, documents and milestones." },
];

const pipeline = [
  { name: "Gridleaf Energy", initials: "GE", category: "CleanTech · Seed", status: "Ready for review", color: "bg-[#dbefe3] text-[#1b573e]" },
  { name: "LedgerLane", initials: "LL", category: "FinTech · Pre-seed", status: "Investor interest", color: "bg-[#eee8da] text-[#68502f]" },
  { name: "Caremesh", initials: "CM", category: "HealthTech · Seed", status: "In diligence", color: "bg-[#e3e9f3] text-[#36527b]" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#14251e] selection:bg-[#c9f474] selection:text-[#14251e]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <header className="border-b border-white/10 bg-[#10241c] text-white">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link href="/" className="inline-flex shrink-0 items-center gap-2.5 font-semibold tracking-tight">
            <span className="grid size-9 place-items-center rounded-xl bg-[#c9f474] text-[#18291e]"><Zap className="size-5 fill-current" aria-hidden="true" /></span>
            StartupMinds
          </Link>
          <nav aria-label="Main navigation" className="hidden gap-8 text-sm font-medium text-[#c3d1c7] md:flex">
            <a className="hover:text-white" href="#workflows">Workflows</a>
            <a className="hover:text-white" href="#roles">Who it’s for</a>
          </nav>
          <Link href="/login" className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-sm font-medium hover:bg-white/10">
            Sign in <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="overflow-hidden bg-[#10241c] text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.04fr_1fr] lg:px-12 lg:py-24">
            <div>
              <p className="mb-6 flex items-center gap-3 text-xs font-semibold tracking-[0.17em] text-[#c9f474] uppercase">
                <span className="h-px w-7 bg-[#c9f474]" /> The fundraising workspace
              </p>
              <h1 className="max-w-2xl text-[clamp(3rem,7.7vw,6.3rem)] leading-[0.98] font-semibold tracking-[-0.075em]">
                From first pitch to <span className="text-[#c9f474]">due diligence.</span>
              </h1>
              <p className="mt-7 max-w-lg text-base leading-relaxed text-[#c3d1c7] sm:text-lg">
                Build your pitch, find the right founders or investors, and keep diligence in one workspace.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/register?role=founder" className="inline-flex items-center gap-2 rounded-full bg-[#c9f474] px-5 py-3 text-sm font-bold text-[#14251e] hover:bg-[#ddffa2]">
                  Start as a founder <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="/register?role=investor" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-semibold hover:bg-white/10">
                  Join as an investor <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <figure className="relative min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-[#f6f7f2] text-[#14251e] shadow-2xl shadow-black/30 sm:rounded-[1.75rem]">
              <div className="flex items-center justify-between border-b border-[#dbe2d9] px-4 py-4 text-xs font-semibold text-[#425d4d] sm:px-6">
                <span className="inline-flex items-center gap-2"><LayoutDashboard className="size-4" aria-hidden="true" /> Investor workspace</span>
                <figcaption className="rounded-full bg-[#e7ece2] px-2.5 py-1">Sample data</figcaption>
              </div>
              <div className="p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs font-medium text-[#526b5b]">Portfolio pipeline</p><p className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Deal flow</p></div>
                  <span className="hidden rounded-full bg-[#dcefdc] px-3 py-1.5 text-xs font-semibold text-[#245a37] sm:inline-flex">Early stage</span>
                </div>
                <div className="mt-5 space-y-2.5">
                  {pipeline.map(({ name, initials, category, status, color }) => (
                    <div key={name} className="flex items-center gap-2.5 rounded-xl border border-[#e1e6df] bg-white p-2.5 sm:gap-3 sm:p-3">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-xs font-bold ${color}`}>{initials}</span>
                      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{name}</p><p className="text-xs text-[#526b5b]">{category}</p></div>
                      <span className="max-w-24 rounded-md bg-[#f2f4ef] px-2 py-1 text-right text-[10px] font-semibold text-[#3d5547] sm:max-w-none sm:text-xs">{status}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#425d4d]">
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
              <article key={title} className="rounded-2xl border border-[#dbe2d9] bg-white p-6 sm:p-7">
                <Icon className="mb-6 size-6 text-[#336447]" aria-hidden="true" />
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4c6154]">{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="roles" className="scroll-mt-6 border-y border-[#dbe2d9] bg-[#eaf0e5]">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
            <h2 className="text-3xl font-semibold tracking-[-0.045em] sm:text-5xl">Choose your workspace</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { role: "founder", label: "For founders", icon: Building2, steps: ["Publish your startup profile", "Submit a pitch for review", "Manage introductions and diligence"] },
                { role: "investor", label: "For investors", icon: Network, steps: ["Complete investor verification", "Discover and shortlist opportunities", "Track deals from introduction to diligence"] },
              ].map(({ role, label, icon: Icon, steps }) => (
                <Link key={role} href={`/register?role=${role}`} className="group relative block rounded-2xl border border-[#dbe2d9] bg-[#f8faf6] p-6 hover:border-[#779381] sm:p-8">
                  <Icon className="mb-4 size-6 text-[#336447]" aria-hidden="true" />
                  <ArrowDownRight className="absolute top-7 right-7 size-5 text-[#336447] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  <h3 className="text-xl font-semibold">{label}</h3>
                  <ul className="mt-4 space-y-2">
                    {steps.map((step) => <li key={step} className="flex items-center gap-2 text-sm text-[#4c6154]"><Check className="size-4 shrink-0 text-[#336447]" aria-hidden="true" />{step}</li>)}
                  </ul>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-7 text-sm sm:px-8 lg:px-12">
        <span className="font-semibold">StartupMinds</span>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-[#4c6154]">
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/login" className="hover:underline">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
