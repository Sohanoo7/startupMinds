"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = String(values.get("password"));
    if (password !== values.get("confirmation")) {
      setError("The passwords do not match.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Use at least 8 characters, including an uppercase letter and a number.");
      return;
    }

    setBusy(true);
    setError("");
    const supabase = createClient();
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      await supabase.auth.signOut();
      setDone(true);
    } catch {
      setError("We couldn’t reach the account service. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return (
    <div className="space-y-4">
      <h2 className="text-3xl font-bold">Password updated</h2>
      <p className="text-muted-foreground">Sign in with your new password.</p>
      <Button asChild><Link href="/login">Sign in</Link></Button>
    </div>
  );

  return (
    <form onSubmit={updatePassword} className="space-y-5">
      <h2 className="text-3xl font-bold">Set a new password</h2>
      <div className="space-y-2">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" name="password" type="password" autoComplete="new-password" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmation">Confirm new password</Label>
        <Input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : "Update password"}</Button>
    </form>
  );
}
