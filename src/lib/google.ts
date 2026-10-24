import { google } from "googleapis";

export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.compose";

export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.APP_URL}/api/gmail/callback`
  );
}