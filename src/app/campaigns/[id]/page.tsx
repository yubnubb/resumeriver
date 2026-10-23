import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";

async function Cards({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) notFound();

  const campaign = await db.orm.public.Campaign.where({ id, userId }).first();
  if (!campaign) notFound();

  const apps = await db.orm.public.Application
    .where({ campaignId: id, userId })
    .all();

  return (
    <>
      <h1 className="text-2xl font-semibold">{campaign.name}</h1>
      <p className="text-sm text-gray-600">
        {apps.length} {apps.length === 1 ? "card" : "cards"}
     </p>
      <ul className="grid gap-3">
        {apps.map((a) => (
          <li key={a.id} className="rounded border p-4 text-sm">
            <p className="text-base font-medium">{a.companyName ?? "Unknown company"}</p>
            <p>{a.jobTitle ?? "Unknown role"}</p>
            <p className="text-gray-600">{a.companyAddress ?? "No address found"}</p>
            <p className={a.toEmail ? "" : "text-red-600"}>
              {a.toEmail ?? "No contact email found in the posting"}
            </p>
            <p className="text-gray-600">Subject: {a.subject ?? "(none)"}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function CampaignPage(props: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <a href="/dashboard" className="text-sm text-blue-700 hover:underline">
        ← Dashboard
      </a>
      <Suspense fallback={<p>Loading…</p>}>
        <Cards params={props.params} />
      </Suspense>
    </main>
  );
}