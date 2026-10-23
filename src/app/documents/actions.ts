"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { parseResume } from "@/lib/ai/parseResume";

const DOC_TYPES = ["RESUME", "COVER_LETTER", "CERTIFICATE", "PORTFOLIO", "OTHER"] as const;
type DocType = (typeof DOC_TYPES)[number];

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Map([
  ["application/pdf", ".pdf"],
  [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".docx",
  ],
]);

export type UploadState = { error?: string; ok?: boolean };

export async function uploadDocument(
  _prev: UploadState,
  formData: FormData
): Promise<UploadState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in again." };

  const type = String(formData.get("type") ?? "");
  const file = formData.get("file");

  if (!DOC_TYPES.includes(type as DocType)) return { error: "Choose a document type." };
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_BYTES) return { error: "The file is larger than 10 MB." };

  const ext = ALLOWED.get(file.type);
  if (!ext) return { error: "Only PDF and DOCX files are allowed." };

  const baseName =
    file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .slice(0, 80) || "document";
  const storagePath = `${userId}/${randomUUID()}-${baseName}${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) return { error: "Upload failed. Please try again." };

  try {
    await db.orm.public.Document.create({
      userId,
      type: type as DocType,
      fileName: file.name,
      storagePath,
    });
  } catch {
    // Don't leave an orphaned file behind if the database write fails.
    await supabase.storage.from("documents").remove([storagePath]);
    return { error: "Could not save the document record." };
  }

  revalidatePath("/documents");
  return { ok: true };
}

export async function deleteDocument(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;

  const doc = await db.orm.public.Document.where({ id, userId }).first();
  if (!doc) return;

  await supabase.storage.from("documents").remove([doc.storagePath]);
  await db.orm.public.Document.where({ id, userId }).delete();
  revalidatePath("/documents");
}

export async function parseDocument(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;

  const doc = await db.orm.public.Document.where({ id, userId }).first();
  if (!doc) return;

  const { data: blob, error } = await supabase.storage
    .from("documents")
    .download(doc.storagePath);
  if (error || !blob) return;

  const buffer = Buffer.from(await blob.arrayBuffer());
  const kind = doc.storagePath.endsWith(".pdf") ? "pdf" : "docx";

  const { resume, usage } = await parseResume(buffer, kind);
  // Log token use so you learn the real cost per résumé.
  console.log("parseResume usage", { documentId: id, ...usage });

  await db.orm.public.Document.where({ id, userId }).update({ parsed: resume });
  revalidatePath("/documents");
  revalidatePath(`/documents/${id}`);
}