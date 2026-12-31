"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Workspace temporarily unavailable</h1>
      <p className="text-muted-foreground">Something went wrong while loading your workspace. Try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild><Link href="/demo">Explore the sample workspace</Link></Button>
      </div>
    </main>
  );
}
