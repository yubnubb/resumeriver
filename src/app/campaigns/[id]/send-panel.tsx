"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { sendCard, type SendState } from "../send-actions";

export function SendPanel({
  id,
  status,
  toEmail,
  connected,
}: {
  id: string;
  status: string;
  toEmail: string | null;
  connected: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    sendCard.bind(null, id),
    {} as SendState
  );

    const router = useRouter();
  useEffect(() => {
    if (state.message) router.refresh();
  }, [state.message, router]);

  if (status === "SENT") {
    return <p className="mt-3 text-sm text-blue-800">This application was sent.</p>;
  }
  if (!connected) {
    return (
      <p className="mt-3 text-sm text-gray-600">
        Connect Gmail (top of the page) to create drafts or send.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2 border-t pt-3 text-sm">
      <p className="text-gray-600">
        These buttons use the last saved version of the card.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="mode"
          value="draft"
          disabled={pending}
          className="rounded border px-3 py-2 disabled:opacity-50"
        >
          Create Gmail draft
        </button>
        <button
          type="submit"
          name="mode"
          value="test"
          disabled={pending}
          className="rounded border px-3 py-2 disabled:opacity-50"
        >
          Send test to me
        </button>
        {status === "APPROVED" && (
          <button
            type="submit"
            name="mode"
            value="launch"
            disabled={pending}
            onClick={(e) => {
              if (
                !confirm(
                  `Send this application to ${toEmail ?? "the employer"} now? This cannot be undone.`
                )
              ) {
                e.preventDefault();
              }
            }}
            className="rounded bg-red-700 px-3 py-2 text-white disabled:opacity-50"
          >
            Launch
          </button>
        )}
      </div>
      {pending && <p className="text-gray-600">Working…</p>}
      {state.error && <p className="text-red-600">{state.error}</p>}
      {state.message && <p className="text-green-700">{state.message}</p>}
    </form>
  );
}