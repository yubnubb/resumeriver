import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/prisma/db";
import { UploadForm } from "./upload-form";
import { deleteDocument, parseDocument } from "./actions";
import { DeleteButton } from "./delete-button";

async function DocumentList() {
  await connection(); // request-time rendering, same pattern as the dashboard
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const docs = await db.orm.public.Document
    .where({ userId })
    .orderBy((d) => d.createdAt.desc())
    .all();

  if (docs.length === 0) {
    return <p className="text-sm text-gray-600">No documents yet.</p>;
  }

  return (
    <ul className="divide-y rounded border">
      {docs.map((d) => (
       <li key={d.id} className="flex items-center justify-between gap-4 p-3 text-sm">
            <Link href={`/documents/${d.id}`} className="truncate hover:underline">
                {d.fileName}
            </Link>
            <span className="flex items-center gap-4">
                <span className="text-gray-600">{String(d.type)}</span>
                <form action={parseDocument.bind(null, d.id)}>
                <button type="submit" className="text-blue-700 hover:underline">
                    {d.parsed ? "Re-parse" : "Parse"}
                </button>
                </form>
                <a href={`/documents/${d.id}/download`} className="text-blue-700 hover:underline">
                Download
                </a>
                <DeleteButton action={deleteDocument.bind(null, d.id)} />
            </span>
        </li>
      ))}
    </ul>
  );
}

export default function DocumentsPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Documents</h1>
      <UploadForm />
      <Suspense fallback={<p>Loading…</p>}>
        <DocumentList />
      </Suspense>
    </main>
  );
}