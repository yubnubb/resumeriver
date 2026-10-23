"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { createCampaign, type CampaignState } from "../actions";

const initial: CampaignState = {};

export default function NewCampaignPage() {
  const [state, formAction, pending] = useActionState(createCampaign, initial);
  const router = useRouter();
    useEffect(() => {
    if (state.campaignId) router.push(`/campaigns/${state.campaignId}`);
    }, [state.campaignId, router]);

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">New campaign</h1>
      <form action={formAction} className="flex flex-col gap-3">
        <input
          name="name"
          placeholder="Campaign name (e.g. IT support, 23 Oct)"
          className="rounded border px-3 py-2"
        />
        <textarea
          name="postings"
          required
          rows={16}
          placeholder={
            "Paste each job posting, including the contact details.\nPut a line with --- between postings."
          }
          className="rounded border px-3 py-2 font-mono text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Reading postings…" : "Create cards"}
        </button>
        {state.error && <p className="text-red-600">{state.error}</p>}
      </form>
    </main>
  );
}