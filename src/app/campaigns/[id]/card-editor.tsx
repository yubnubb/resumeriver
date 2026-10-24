"use client";

import { useActionState } from "react";
import { updateCard, type CardState } from "../card-actions";
import { SendPanel } from "./send-panel";

export type CardData = {
  id: string;
  status: string;
  companyName: string | null;
  jobTitle: string | null;
  companyAddress: string | null;
  toEmail: string | null;
  subject: string | null;
  letterText: string | null;
  emailBody: string;
  changes: string[];
};

export function CardEditor({
  card,
  gmailConnected,
}: {
  card: CardData;
  gmailConnected: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    updateCard.bind(null, card.id),
    {} as CardState
  );
  const locked = card.status === "SENT";
  const approved = card.status === "APPROVED";

  return (
    <li className="rounded border p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-medium">
            {card.companyName ?? "Unknown company"}
          </p>
          <p>{card.jobTitle ?? "Unknown role"}</p>
          <p className="text-gray-600">
            {card.companyAddress ?? "No address found"}
          </p>
        </div>
        <span
          className={`rounded px-2 py-0.5 text-xs ${
            card.status === "SENT"
              ? "bg-blue-100 text-blue-800"
              : approved
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {card.status}
        </span>
      </div>

      <form action={formAction} className="mt-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          Send to
          <input
            name="toEmail"
            defaultValue={card.toEmail ?? ""}
            disabled={locked}
            placeholder="No contact email found in the posting"
            className="rounded border px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          Subject
          <input
            name="subject"
            defaultValue={card.subject ?? ""}
            disabled={locked}
            className="rounded border px-3 py-2"
          />
        </label>

        {card.changes.length > 0 && (
          <details>
            <summary className="cursor-pointer text-blue-700">
              What Claude changed ({card.changes.length})
            </summary>
            <ul className="mt-2 list-disc pl-5 text-gray-700">
              {card.changes.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </details>
        )}

        <label className="flex flex-col gap-1">
          Cover letter
          <textarea
            name="letterText"
            defaultValue={card.letterText ?? ""}
            disabled={locked}
            rows={18}
            placeholder="Letter not adjusted yet"
            className="rounded border px-3 py-2 font-sans"
          />
        </label>

        <label className="flex flex-col gap-1">
          Email text
          <textarea
            name="emailBody"
            defaultValue={card.emailBody}
            disabled={locked}
            rows={9}
            className="rounded border px-3 py-2 font-sans"
          />
        </label>

        <p className="text-gray-600">
          Attachments: cover letter (PDF, made from the text above) and your
          latest résumé.{" "}
          {card.letterText && (
            <a
              href={`/applications/${card.id}/letter`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline"
            >
              Preview PDF
            </a>
          )}
        </p>

        {!locked && (
          <div className="flex gap-3">
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={pending}
              className="rounded border px-3 py-2 disabled:opacity-50"
            >
              Save draft
            </button>
            <button
              type="submit"
              name="intent"
              value="approve"
              disabled={pending}
              className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
            >
              {approved ? "Approved ✓ (re-approve)" : "Approve"}
            </button>
          </div>
        )}
        {state.error && <p className="text-red-600">{state.error}</p>}
        {state.message && <p className="text-green-700">{state.message}</p>}
      </form>

      <SendPanel
        id={card.id}
        status={card.status}
        toEmail={card.toEmail}
        connected={gmailConnected}
      />
    </li>
  );
}