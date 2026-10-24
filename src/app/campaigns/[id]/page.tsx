import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { defaultEmailBody } from "@/lib/email/body";
import { AdjustButton } from "./adjust-button";
import { CardEditor } from "./card-editor";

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
  const gmail = await db.orm.public.GoogleConnection.where({ userId }).first();

  const approvedCount = apps.filter((a) => String(a.status) === "APPROVED").length;

  return (
    <>
      <h1 className="text-2xl font-semibold">{campaign.name}</h1>
      <p className="text-sm text-gray-600">
        {apps.length} {apps.length === 1 ? "card" : "cards"} · {approvedCount} approved
      </p>

      <p className="text-sm">
        {gmail ? (
          <span className="text-green-700">
            Gmail connected as {gmail.email}.{" "}
            <a href="/api/gmail/connect" className="text-blue-700 hover:underline">
              Reconnect
            </a>
          </span>
        ) : (
          <a href="/api/gmail/connect" className="text-blue-700 hover:underline">
            Connect Gmail
          </a>
        )}
      </p>

      <AdjustButton
        campaignId={id}
        remaining={apps.filter((a) => !a.letterText).length}
      />
      <ul className="grid gap-3">
        {apps.map((a) => (
          <CardEditor
            key={a.id}
            gmailConnected={!!gmail}
            card={{
              id: a.id,
              status: String(a.status),
              companyName: a.companyName,
              jobTitle: a.jobTitle,
              companyAddress: a.companyAddress,
              toEmail: a.toEmail,
              subject: a.subject,
              letterText: a.letterText,
              emailBody: a.emailBody ?? defaultEmailBody(a),
              changes: (a.letterChanges as string[] | null) ?? [],
            }}
          />
        ))}
      </ul>
    </>
  );
}

export default function CampaignPage(props: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <a href="/dashboard" className="text-sm text-blue-700 hover:underline">
        ← Dashboard
      </a>
      <Suspense fallback={<p>Loading…</p>}>
        <Cards params={props.params} />
      </Suspense>
    </main>
  );
}