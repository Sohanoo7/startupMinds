import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Providers } from "@/components/common/providers";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: {
    default: "StartupMinds — Where Startups Meet Their Future",
    template: "%s | StartupMinds",
  },
  description:
    "StartupMinds is a fundraising workspace for founders, investors and pitch reviewers.",
  keywords: ["startup", "investor", "fundraising", "India", "venture capital", "ecosystem"],
  openGraph: {
    type: "website",
    siteName: "StartupMinds",
    title: "StartupMinds — Where Startups Meet Their Future",
    description: "A fundraising workspace for founders, investors and pitch reviewers.",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}
