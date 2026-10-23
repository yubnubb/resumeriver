import { db } from "@/prisma/db";

// Mirror the Supabase auth user into our own User table. Safe to call repeatedly.
export async function ensureUser(id: string, email: string) {
  await db.orm.public.User.upsert({
    create: { id, email },
    update: { email },
    conflictOn: { id },
  });
}