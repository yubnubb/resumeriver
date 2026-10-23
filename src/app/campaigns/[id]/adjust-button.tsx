"use client";

import { useActionState } from "react";
import { adjustLetters, type AdjustState } from "../letter-actions";

export function AdjustButton({
  campaignId,
  remaining,
}: {
  campaignId: string;
  remaining: number;
}) {
  const [state, formAction, pending] = useActionState(
    adjustLetters.bind(null, campaignId),
    {} as AdjustState
  );

  if (remaining === 0) return null;

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending
          ? "Adjusting letters… (this can take a minute)"
          : `Adjust letters (${remaining} left)`}
      </button>
      {state.error && <p className="text-red-600">{state.error}</p>}
    </form>
  );
}