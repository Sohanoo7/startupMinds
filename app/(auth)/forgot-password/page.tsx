import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return <Suspense fallback={<h1 className="text-3xl font-bold tracking-tight">Reset password</h1>}><ForgotPasswordForm /></Suspense>;
}
