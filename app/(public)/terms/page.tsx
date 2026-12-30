import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-6 py-16">
      <Link href="/" className="text-sm font-medium text-primary hover:underline">StartupMinds</Link>
      <h1 className="text-4xl font-bold tracking-tight">Terms of use</h1>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Accounts and conduct</h2>
        <p className="text-muted-foreground">Use accurate account and company information. Upload documents you have permission to share. Protect your credentials and keep private messages and diligence material confidential.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Pitches and diligence</h2>
        <p className="text-muted-foreground">StartupMinds provides tools for introductions, screening and collaboration. Founders and investors are responsible for checking claims, completing their own diligence and making their own decisions. Scores and reviewer feedback are screening inputs.</p>
      </section>
      <Link href="/privacy" className="text-sm font-medium text-primary hover:underline">Read about privacy</Link>
    </main>
  );
}
