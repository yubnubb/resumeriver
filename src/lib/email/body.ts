export function contactGreeting(letterText: string | null) {
  const m = letterText?.match(/^\s*Dear [^\n,]+,/m);
  return m ? m[0].trim() : "Dear Hiring Team,";
}

// Reads the name under "Kind regards," in the letter.
export function senderName(letterText: string | null) {
  const m = letterText?.match(
    /(?:Kind regards|Best regards|Yours sincerely|Sincerely)[,]?\s*\n+\s*([^\n]+)/i
  );
  return m ? m[1].trim() : null;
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