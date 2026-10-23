import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL("/login", request.url));

  const doc = await db.orm.public.Document.where({ id, userId }).first();
  if (!doc) return new NextResponse("Not found", { status: 404 });

  // Short-lived link (60 seconds) so the file itself stays private.
  const { data: signed, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storagePath, 60, { download: doc.fileName });
  if (error || !signed) {
    return new NextResponse("Could not create download link", { status: 500 });
  }
  return NextResponse.redirect(signed.signedUrl);
}