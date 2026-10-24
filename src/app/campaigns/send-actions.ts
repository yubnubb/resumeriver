"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { letterToPdf, pdfFileName } from "@/lib/pdf/letterPdf";
import { senderName } from "@/lib/email/body";
import { gmailFor, buildRaw } from "@/lib/email/send";

const DAILY_CAP = 15;

export type SendState = { error?: string; message?: string };

function berlinDay(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(d);
}
// Database timestamps come back as text like "2026-10-23 14:05:01.123+00".
function parseDbTime(s: string) {
  return new Date(`${s.slice(0, 10)}T${s.slice(11, 19)}Z`);
}

export async function sendCard(
  id: string,
  _prev: SendState,
  formData: FormData
): Promise<SendState> {
  const mode = String(formData.get("mode") ?? "");
  if (!["draft", "test", "launch"].includes(mode)) {
    return { error: "Unknown action." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in again." };

  const app = await db.orm.public.Application.where({ id, userId }).first();
  if (!app) return { error: "Card not found." };
  if (String(app.status) === "SENT") return { error: "Already sent." };
  if (!app.letterText || !app.toEmail || !app.subject || !app.emailBody) {
    return {
      error: "Save the card first: it needs a letter, address, subject and email text.",
    };
  }
  if (mode === "launch" && String(app.status) !== "APPROVED") {
    return { error: "Approve the card first." };
  }

  const conn = await gmailFor(userId);
  if (!conn) return { error: "Connect Gmail first." };

  if (mode === "launch") {
    const mine = await db.orm.public.Application.where({ userId }).all();
    const today = berlinDay(new Date());
    const sentToday = mine.filter(
      (a) => a.sentAt && berlinDay(parseDbTime(String(a.sentAt))) === today
    ).length;
    if (sentToday >= DAILY_CAP) {
      return { error: `Daily limit reached (${DAILY_CAP}). Try again tomorrow.` };
    }
  }

  const docs = await db.orm.public.Document
    .where({ userId })
    .orderBy((d) => d.createdAt.desc())
    .all();
  const resumeDoc = docs.find((d) => String(d.type) === "RESUME");
  if (!resumeDoc) return { error: "Upload your résumé first." };

  const { data: blob, error: dlError } = await supabase.storage
    .from("documents")
    .download(resumeDoc.storagePath);
  if (dlError || !blob) return { error: "Could not read your résumé file." };

  const name = senderName(app.letterText);
  const pdf = await letterToPdf(app.letterText, `Cover letter ${name ?? ""}`.trim());

  const attachments = [
    {
      filename: pdfFileName(name),
      content: Buffer.from(pdf),
      contentType: "application/pdf",
    },
    {
      filename: resumeDoc.fileName,
      content: Buffer.from(await blob.arrayBuffer()),
      contentType: resumeDoc.storagePath.endsWith(".pdf")
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
  ];

  const cleanName = name?.replace(/["<>]/g, "");
  const from = cleanName ? `"${cleanName}" <${conn.email}>` : conn.email;
  const isTest = mode === "test";

  try {
    const raw = await buildRaw({
      from,
      to: isTest ? conn.email : app.toEmail,
      subject: isTest ? `[TEST] ${app.subject}` : app.subject,
      text: app.emailBody,
      attachments,
    });

    if (mode === "draft") {
      const res = await conn.gmail.users.drafts.create({
        userId: "me",
        requestBody: { message: { raw } },
      });
      await db.orm.public.Application.where({ id, userId }).update({
        gmailDraftId: res.data.id ?? null,
      });
      return { message: "Draft created. Check your Gmail Drafts folder." };
    }

    const res = await conn.gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });

    if (isTest) return { message: `Test sent to ${conn.email}.` };

    await db.orm.public.Application.where({ id, userId }).update({
      status: "SENT",
      sentAt: new Date().toISOString(),
      gmailMessageId: res.data.id ?? null,
    });
    if (app.campaignId) revalidatePath(`/campaigns/${app.campaignId}`);
    return { message: `Sent to ${app.toEmail}.` };
  } catch (e) {
    console.error("sendCard failed", e);
    const msg = String(e);
    if (msg.includes("invalid_grant")) {
      return { error: "Google access expired. Reconnect Gmail and try again." };
    }
    return { error: "Gmail rejected the request. Check the terminal for details." };
  }
}