import type { Metadata } from "next";

import { DemoWorkspace } from "@/components/demo/workspace";

export const metadata: Metadata = {
  title: "Sample fundraising workspace",
  description: "Explore a fictional StartupMinds workspace as a founder, investor or reviewer.",
};

export default function DemoPage() {
  return <DemoWorkspace />;
}
