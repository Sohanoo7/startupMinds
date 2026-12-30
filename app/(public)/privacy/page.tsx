import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-6 py-16">
      <Link href="/" className="text-sm font-medium text-primary hover:underline">StartupMinds</Link>
      <h1 className="text-4xl font-bold tracking-tight">Privacy</h1>
      <p className="text-muted-foreground">StartupMinds stores account details and the information you enter in your fundraising workspace.</p>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">What other members can see</h2>
        <p className="text-muted-foreground">Profile names, avatars and profile details can appear in the directory. Published startup listings show business information. Approved investors can access published pitch content. Conversations and deal rooms are restricted to participants.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Documents and integrations</h2>
        <p className="text-muted-foreground">Identity verification documents are stored in a private bucket and are available to authorized administrators for review. StartupMinds uses Supabase for accounts, data and file storage. When optional pitch analysis is configured and requested, selected pitch details are sent to Groq. When notification email is enabled, Resend processes the email and delivery details.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Your account</h2>
        <p className="text-muted-foreground">Use dashboard settings to update your profile and notification preferences. Keep sensitive personal or business information out of public fields.</p>
      </section>
    </main>
  );
}
