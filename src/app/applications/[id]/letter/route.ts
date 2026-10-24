import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { letterToPdf, pdfFileName } from "@/lib/pdf/letterPdf";
import { senderName } from "@/lib/email/body";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL("/login", request.url));

  const app = await db.orm.public.Application.where({ id, userId }).first();
  if (!app?.letterText) return new NextResponse("No letter yet", { status: 404 });

  const name = senderName(app.letterText);
  const bytes = await letterToPdf(app.letterText, `Cover letter ${name ?? ""}`.trim());

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfFileName(name)}"`,
    },
  });
}