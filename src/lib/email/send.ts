import MailComposer from "nodemailer/lib/mail-composer";
import { google } from "googleapis";
import { db } from "@/prisma/db";
import { decrypt } from "@/lib/crypto";
import { oauthClient } from "@/lib/google";

export async function gmailFor(userId: string) {
  const conn = await db.orm.public.GoogleConnection.where({ userId }).first();
  if (!conn) return null;
  const auth = oauthClient();
  auth.setCredentials({ refresh_token: decrypt(conn.refreshTokenEnc) });
  return { gmail: google.gmail({ version: "v1", auth }), email: conn.email };
}

export async function buildRaw(opts: {
  from: string;
  to: string;
  subject: string;
  text: string;
  attachments: { filename: string; content: Buffer; contentType: string }[];
}) {
  const mail = new MailComposer({
    from: opts.from,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    attachments: opts.attachments,
  });
  const message = await mail.compile().build();
  return message.toString("base64url");
}