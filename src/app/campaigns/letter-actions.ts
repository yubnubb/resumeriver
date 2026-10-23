"use server";

import { revalidatePath } from "next/cache";
import mammoth from "mammoth";
import { createClient } from "@/lib/supabase/server";
import { adjustLetter, type SourceDoc } from "@/lib/ai/adjustLetter";
import { db } from "@/prisma/db";

export type AdjustState = { error?: string; done?: number };

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function loadSourceDoc(
  supabase: Supabase,
  storagePath: string
): Promise<SourceDoc | null> {
  const { data, error } = await supabase.storage
    .from("documents")
    .download(storagePath);
  if (error || !data) return null;

  const buffer = Buffer.from(await data.arrayBuffer());
  if (storagePath.endsWith(".pdf")) {
    return { kind: "pdf", base64: buffer.toString("base64") };
  }
  const { value } = await mammoth.extractRawText({ buffer });
  return { kind: "text", text: value };
}

export async function adjustLetters(
  campaignId: string,
  _prev: AdjustState,
  _formData: FormData
): Promise<AdjustState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in again." };

  const campaign = await db.orm.public.Campaign.where({ id: campaignId, userId }).first();
  if (!campaign) return { error: "Campaign not found." };

  const docs = await db.orm.public.Document
    .where({ userId })
    .orderBy((d) => d.createdAt.desc())
    .all();
  const letterDoc = docs.find((d) => String(d.type) === "COVER_LETTER");
  const resumeDoc = docs.find((d) => String(d.type) === "RESUME");
  if (!letterDoc) return { error: "Upload your base cover letter first (type: Cover letter)." };
  if (!resumeDoc) return { error: "Upload your résumé first (type: Résumé)." };

  const [baseLetter, resume] = await Promise.all([
    loadSourceDoc(supabase, letterDoc.storagePath),
    loadSourceDoc(supabase, resumeDoc.storagePath),
  ]);
  if (!baseLetter || !resume) return { error: "Could not read your documents." };

  const apps = await db.orm.public.Application.where({ campaignId, userId }).all();
  const todo = apps.filter((a) => !a.letterText); // never pay twice for the same card
  if (todo.length === 0) return { done: 0 };

  let done = 0;
  for (let i = 0; i < todo.length; i += 3) {
    const batch = todo.slice(i, i + 3);
    const results = await Promise.allSettled(
      batch.map(async (a) => {
        const job = await db.orm.public.Job.where({ id: a.jobId, userId }).first();
        if (!job?.description) throw new Error("No posting text");

        const { result, usage } = await adjustLetter({
          baseLetter,
          resume,
          posting: job.description,
          companyName: a.companyName,
          jobTitle: a.jobTitle,
        });
        console.log("adjustLetter usage", {
          company: a.companyName,
          input: usage.input_tokens,
          output: usage.output_tokens,
        });

        await db.orm.public.Application.where({ id: a.id, userId }).update({
          letterText: result.letter,
          letterChanges: result.changes,
        });
      })
    );
    results.forEach((r) => {
      if (r.status === "rejected") console.error("adjustLetter failed", r.reason);
    });
    done += results.filter((r) => r.status === "fulfilled").length;
  }

  revalidatePath(`/campaigns/${campaignId}`);
  const failed = todo.length - done;
  return failed
    ? { done, error: `${failed} letter(s) failed. Click again to retry only those.` }
    : { done };
}