import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  email: string | null;
  name: string;
  firstName: string;
  initial: string;
};

// The signed-in user, or null. cache() means several components on one page
// share a single lookup per request. Call `await connection()` inside a
// <Suspense> boundary before using it, like the other pages do.
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const email = typeof claims.email === "string" ? claims.email : null;
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = [meta.full_name, meta.name]
    .find((v): v is string => typeof v === "string" && v.trim().length > 0)
    ?.trim();

  const name = fullName ?? email ?? "Your account";
  const firstName = fullName ? fullName.split(/\s+/)[0] : "";

  return {
    id: claims.sub,
    email,
    name,
    firstName,
    initial: (firstName || name).charAt(0).toUpperCase(),
  };
});