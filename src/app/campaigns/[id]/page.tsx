import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { AdjustButton } from "./adjust-button";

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
        <AdjustButton
        campaignId={id}
        remaining={apps.filter((a) => !a.letterText).length}
        />
        <ul className="grid gap-3">
        {apps.map((a) => {
            const changes = (a.letterChanges as string[] | null) ?? [];
            return (
            <li key={a.id} className="rounded border p-4 text-sm">
                <p className="text-base font-medium">{a.companyName ?? "Unknown company"}</p>
                <p>{a.jobTitle ?? "Unknown role"}</p>
                <p className="text-gray-600">{a.companyAddress ?? "No address found"}</p>
                <p className={a.toEmail ? "" : "text-red-600"}>
                {a.toEmail ?? "No contact email found in the posting"}
                </p>
                <p className="text-gray-600">Subject: {a.subject ?? "(none)"}</p>
                {a.letterText ? (
                <details className="mt-3">
                    <summary className="cursor-pointer text-blue-700">
                    Letter and changes
                    </summary>
                    {changes.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 text-gray-700">
                        {changes.map((c, i) => (
                        <li key={i}>{c}</li>
                        ))}
                    </ul>
                    )}
                    <pre className="mt-2 whitespace-pre-wrap rounded bg-gray-50 p-3 font-sans">
                    {a.letterText}
                    </pre>
                </details>
                ) : (
                <p className="mt-3 text-gray-500">Letter not adjusted yet</p>
                )}
            </li>
            );
        })}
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