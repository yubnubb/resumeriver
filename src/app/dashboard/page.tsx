import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function UserEmail() {
  await connection(); // opt in to request-time rendering
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (
    <p className="mt-2">Signed in as {data?.claims?.email as string}</p>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <Suspense fallback={<p className="mt-2">Loading…</p>}>
        <UserEmail />
      </Suspense>
    </main>
  );
}