import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const id = z.string().uuid().safeParse(request.nextUrl.searchParams.get("document_id"));
  if (!id.success) return Response.json({ error: "A valid document ID is required" }, { status: 400 });

  const { data: document } = await supabase.from("kyc_documents")
    .select("document_url, investors!inner(user_id)")
    .eq("id", id.data)
    .maybeSingle();
  if (!document) return Response.json({ error: "Document not found" }, { status: 404 });

  const investor = document.investors as unknown as { user_id: string };
  const path = String(document.document_url);
  if (!path.startsWith(`${investor.user_id}/`) || !/^[a-zA-Z0-9/_-]+\.(pdf|png|jpe?g)$/i.test(path)) {
    return Response.json({ error: "Document not found in private storage" }, { status: 404 });
  }

  const { data, error } = await supabase.storage.from("kyc-documents").createSignedUrl(path, 120);
  if (error || !data) return Response.json({ error: "Document unavailable" }, { status: 404 });
  return Response.json({ url: data.signedUrl, signed: true, expires_in: 120 });
}
