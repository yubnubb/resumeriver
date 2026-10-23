import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";

async function ParsedView({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) notFound();

  const doc = await db.orm.public.Document.where({ id, userId }).first();
  if (!doc) notFound();

  return (
    <>
      <h1 className="text-2xl font-semibold">{doc.fileName}</h1>
      {doc.parsed ? (
        <pre className="overflow-x-auto rounded border p-4 text-xs">
          {JSON.stringify(doc.parsed, null, 2)}
        </pre>
      ) : (
        <p>Not parsed yet. Go back and click Parse.</p>
      )}
    </>
  );
}

export default function DocumentPage(props: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <a href="/documents" className="text-sm text-blue-700 hover:underline">
        ← Documents
      </a>
      <Suspense fallback={<p>Loading…</p>}>
        <ParsedView params={props.params} />
      </Suspense>
    </main>
  );
}