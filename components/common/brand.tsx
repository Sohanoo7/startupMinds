import { Zap } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center gap-2.5 font-semibold tracking-tight", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-lime text-brand-ink">
        <Zap className="size-5 fill-current" aria-hidden="true" />
      </span>
      StartupMinds
    </Link>
  );
}
