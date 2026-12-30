import { LoginForm } from "@/components/auth/login-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign In" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ confirmed?: string; error?: string }>;
}) {
  const query = await searchParams;
  const notice = query.confirmed === "pending" ? "Check your email and follow the confirmation link before signing in."
    : query.error === "inactive" ? "This account is unavailable. Contact your administrator."
      : query.error === "link" ? "That sign-in link has expired or was already used." : undefined;
  return <LoginForm notice={notice} />;
}
