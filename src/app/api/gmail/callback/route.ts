import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { createClient } from "@/lib/supabase/server";
import { oauthClient } from "@/lib/google";
import { encrypt } from "@/lib/crypto";
import { db } from "@/prisma/db";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const fail = () => NextResponse.redirect(`${origin}/dashboard?gmail=error`);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(`${origin}/login`);

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("gmail_oauth_state")?.value;
  if (!code || !state || !expected || state !== expected) return fail();

  try {
    const client = oauthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.refresh_token) return fail();

    client.setCredentials(tokens);
    const gmail = google.gmail({ version: "v1", auth: client });
    const profile = await gmail.users.getProfile({ userId: "me" });
    const email = profile.data.emailAddress;
    if (!email) return fail();

    await db.orm.public.GoogleConnection.upsert({
      create: { userId, email, refreshTokenEnc: encrypt(tokens.refresh_token) },
      update: { email, refreshTokenEnc: encrypt(tokens.refresh_token) },
      conflictOn: { userId },
    });
  } catch (e) {
    console.error("gmail callback failed", e);
    return fail();
  }

  const res = NextResponse.redirect(`${origin}/dashboard?gmail=connected`);
  res.cookies.delete("gmail_oauth_state");
  return res;
}