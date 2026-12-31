import { LoginForm } from "@/components/auth/login-form";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage() {
  return <Suspense fallback={<h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>}><LoginForm /></Suspense>;
}
