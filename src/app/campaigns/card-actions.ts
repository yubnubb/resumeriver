"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";

export type CardState = { error?: string; message?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function updateCard(
  id: string,
  _prev: CardState,
  formData: FormData
): Promise<CardState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in again." };

  const app = await db.orm.public.Application.where({ id, userId }).first();
  if (!app) return { error: "Card not found." };
  if (String(app.status) === "SENT") {
    return { error: "This application was already sent." };
  }

  const intent = String(formData.get("intent") ?? "save");
  const toEmail = String(formData.get("toEmail") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const letterText = String(formData.get("letterText") ?? "").trim();
  const emailBody = String(formData.get("emailBody") ?? "").trim();

  if (intent === "approve") {
    if (!EMAIL.test(toEmail)) {
      return { error: "Enter a valid email address before approving." };
    }
    if (!subject) return { error: "Add a subject before approving." };
    if (letterText.length < 50) {
      return { error: "The letter is missing or too short to approve." };
    }
    if (/\[[^\]]{1,40}\]/.test(letterText)) {
      return { error: "The letter still has a [placeholder]. Fix it first." };
    }
    if (emailBody.length < 20) {
      return { error: "Add the email text before approving." };
    }
  }

  await db.orm.public.Application.where({ id, userId }).update({
    toEmail: toEmail || null,
    subject: subject || null,
    letterText: letterText || null,
    emailBody: emailBody || null,
    status: intent === "approve" ? "APPROVED" : "DRAFT",
  });

  if (app.campaignId) revalidatePath(`/campaigns/${app.campaignId}`);
  return { message: intent === "approve" ? "Approved." : "Saved." };
}