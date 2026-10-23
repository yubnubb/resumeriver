import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureUser } from "@/lib/ensureUser";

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
    </main>
  );
}