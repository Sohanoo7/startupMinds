import { RegisterForm } from "@/components/auth/register-form";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Create Account" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<p role="status">Loading registration…</p>}>
      <RegisterForm />
    </Suspense>
  );
}
