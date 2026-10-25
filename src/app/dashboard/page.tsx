import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureUser } from "@/lib/ensureUser";
import { db } from "@/prisma/db";

async function UserEmail() {
  await connection(); // request-time rendering
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (claims?.sub && claims.email) {
    await ensureUser(claims.sub, claims.email as string);
  }

  return <p className="mt-2">Signed in as {claims?.email as string}</p>;
}

async function Campaigns() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const campaigns = await db.orm.public.Campaign
    .where({ userId })
    .orderBy((c) => c.createdAt.desc())
    .all();
  const apps = await db.orm.public.Application.where({ userId }).all();

  if (campaigns.length === 0) {
    return <p className="mt-6 text-sm text-gray-600">No campaigns yet.</p>;
  }

  return (
    <ul className="mt-6 grid gap-3">
      {campaigns.map((c) => {
        const mine = apps.filter((a) => a.campaignId === c.id);
        const approved = mine.filter((a) => String(a.status) === "APPROVED").length;
        const sent = mine.filter((a) => String(a.status) === "SENT").length;
        return (
          <li key={c.id} className="rounded border p-3 text-sm">
            <a
              href={`/campaigns/${c.id}`}
              className="text-base font-medium text-blue-700 hover:underline"
            >
              {c.name}
            </a>
            <p className="text-gray-600">
              {mine.length} {mine.length === 1 ? "card" : "cards"} · {approved} approved · {sent} sent
              {" · "}
              {String(c.createdAt).slice(0, 10)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <Suspense fallback={<p className="mt-2">Loading…</p>}>
        <UserEmail />
      </Suspense>
      <nav className="mt-6 flex gap-4 text-blue-700">
        <a href="/documents" className="hover:underline">Documents</a>
        <a href="/campaigns/new" className="hover:underline">New campaign</a>
      </nav>
      <h2 className="mt-8 text-lg font-medium">Your campaigns</h2>
      <Suspense fallback={<p className="mt-2 text-sm">Loading…</p>}>
        <Campaigns />
      </Suspense>
    </main>
  );
}