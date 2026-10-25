"use server";

import { createClient } from "@/lib/supabase/server";
import { extractPosting } from "@/lib/ai/extractPosting";
import { db } from "@/prisma/db";

const MAX_POSTINGS = 25;
const MAX_CHARS = 15000;

export type CampaignState = { error?: string; campaignId?: string };

export async function createCampaign(
  _prev: CampaignState,
  formData: FormData
): Promise<CampaignState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Please sign in again." };

  const today = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Berlin",
  }).format(new Date());
  const name = String(formData.get("name") ?? "").trim() || `Campaign ${today}`;
  const raw = String(formData.get("postings") ?? "");

  const chunks = raw
    .split(/^\s*-{3,}\s*$/m)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  if (chunks.length === 0) return { error: "Paste at least one job posting." };
  if (chunks.length > MAX_POSTINGS)
    return { error: `Please paste at most ${MAX_POSTINGS} postings at a time.` };
  if (chunks.some((c) => c.length > MAX_CHARS))
    return { error: "One posting is too long (limit 15,000 characters)." };

  let extracted;
  try {
    extracted = await Promise.all(chunks.map((c) => extractPosting(c)));
  } catch {
    return { error: "Could not read one of the postings. Please try again." };
  }

  // Log token use so you learn the real cost per campaign.
  console.log(
    "extractPosting usage",
    extracted.map((e) => ({
      input: e.usage.input_tokens,
      output: e.usage.output_tokens,
    }))
  );

  const campaign = await db.orm.public.Campaign.create({
    userId,
    name,
    rawPostings: raw,
  });

  for (let i = 0; i < chunks.length; i++) {
    const p = extracted[i].posting;

    const company = await db.orm.public.Company.create({
      userId,
      name: p.companyName ?? "Unknown company",
      notes: { address: p.companyAddress },
    });

    const job = await db.orm.public.Job.create({
      userId,
      companyId: company.id,
      title: p.jobTitle ?? "Unknown role",
      description: chunks[i],
    });

    const subject = p.jobTitle
      ? `Application: ${p.jobTitle}${
          p.referenceNumber ? ` (Ref. ${p.referenceNumber})` : ""
        }`
      : null;

    await db.orm.public.Application.create({
      userId,
      jobId: job.id,
      campaignId: campaign.id,
      companyName: p.companyName,
      companyAddress: p.companyAddress,
      jobTitle: p.jobTitle,
      toEmail: p.toEmail,
      subject,
    });
  }

  return { campaignId: campaign.id };
}