import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { Brand } from "@/components/common/brand";
import { ThemeToggle } from "@/components/common/theme-toggle";

const TRUST_POINTS = [
  "AI-assisted pitch feedback",
  "Identity review for investor access",
  "Startup health scoring across 8 dimensions",
  "Private deal rooms with milestone tracking",
  "Structured feedback from pitch reviewers",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
      <aside className="hidden flex-col justify-between gap-16 overflow-hidden bg-brand-forest p-10 text-white lg:flex xl:p-14">
        <Brand />
        <div className="max-w-xl pb-10">
          <p className="text-sm font-medium text-brand-lime">The fundraising workspace</p>
          <p className="mt-5 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Raise capital smarter.<br />
            <span className="text-brand-lime">Find the right investors.</span>
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-mint">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-brand-lime" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          <Link href="/demo" className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-brand-lime hover:underline">
            Explore the sample workspace <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col bg-background">
        <header className="flex items-center justify-between px-6 pt-5 lg:justify-end lg:px-10">
          <Brand className="lg:hidden" />
          <ThemeToggle />
        </header>
        <main className="grid flex-1 place-items-center px-6 py-9 sm:px-12 lg:pb-16">
          <div className="w-full max-w-md">
            {hasSupabaseConfig() ? children : (
              <div className="space-y-4">
                <h1 className="text-3xl font-bold">Account service unavailable</h1>
                <p className="text-muted-foreground">You can still explore the sample workspace.</p>
                <Link className="text-primary underline" href="/demo">Open the demo</Link>
              </div>
            )}
            <Link href="/demo" className="mt-7 block text-center text-sm font-medium text-primary hover:underline lg:hidden">
              Explore the sample workspace
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
