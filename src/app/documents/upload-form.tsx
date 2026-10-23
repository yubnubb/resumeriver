"use client";

import { useActionState } from "react";
import { uploadDocument, type UploadState } from "./actions";

const initialState: UploadState = {};

export function UploadForm() {
  const [state, formAction, pending] = useActionState(
    uploadDocument,
    initialState
  );

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded border p-4">
      <label className="flex flex-col gap-1 text-sm">
        Document type
        <select name="type" required className="rounded border px-3 py-2">
          <option value="RESUME">Résumé</option>
          <option value="COVER_LETTER">Cover letter</option>
          <option value="CERTIFICATE">Certificate</option>
          <option value="PORTFOLIO">Portfolio</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        File (PDF or DOCX, max 10 MB)
        <input
          type="file"
          name="file"
          accept=".pdf,.docx"
          required
          className="rounded border px-3 py-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Uploading…" : "Upload"}
      </button>
      {state.error && <p className="text-red-600">{state.error}</p>}
      {state.ok && <p className="text-green-700">Uploaded.</p>}
    </form>
  );
}