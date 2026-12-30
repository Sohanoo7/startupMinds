import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") return { rules: { userAgent: "*", disallow: "/" } };
  const base = process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard/", "/reset-password"] },
    ...(base ? { sitemap: new URL("/sitemap.xml", base).href } : {}),
  };
}
