export function contactGreeting(letterText: string | null) {
  const m = letterText?.match(/^\s*Dear [^\n,]+,/m);
  return m ? m[0].trim() : "Dear Hiring Team,";
}

// Reads the name under the closing line ("Kind regards," etc.).
// Falls back to the first line of the letter if it looks like a name.
export function senderName(letterText: string | null) {
  const m = letterText?.match(
    /(?:Kind regards|Best regards|Yours sincerely|Sincerely)[,]?\s*\n+\s*([^\n]+)/i
  );
  if (m) return m[1].trim();

  const first = letterText?.split("\n").find((l) => l.trim())?.trim();
  if (first && /^[\p{L}.'-]+(\s+[\p{L}.'-]+){1,3}$/u.test(first)) return first;
  return null;
}

export function defaultEmailBody(a: {
  letterText: string | null;
  jobTitle: string | null;
  subject: string | null;
}) {
  const role = a.jobTitle ?? "the advertised position";
  const ref = a.subject?.match(/\(Ref\. ([^)]+)\)/)?.[1];
  const name = senderName(a.letterText);

  return [
    contactGreeting(a.letterText),
    "",
    `Please find attached my application for the position of ${role}${
      ref ? ` (Ref. ${ref})` : ""
    }. The attachments are my cover letter and my curriculum vitae.`,
    "",
    "I would be glad to tell you more about my background in an interview.",
    "",
    "Kind regards,",
    name ?? "",
  ]
    .join("\n")
    .trim();
}