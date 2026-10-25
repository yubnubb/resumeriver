// The daily sending limit, in one place so the send action and the
// dashboard can never disagree about it.
export const DAILY_CAP = 15;

// Calendar day in Berlin, as "2026-10-25".
export function berlinDay(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(d);
}

// Database timestamps come back as text like "2026-10-23 14:05:01.123+00".
export function parseDbTime(s: string) {
  return new Date(`${s.slice(0, 10)}T${s.slice(11, 19)}Z`);
}

// How many of these applications were sent today (Berlin time).
export function countSentToday(apps: { sentAt?: unknown }[]) {
  const today = berlinDay(new Date());
  return apps.filter(
    (a) => a.sentAt && berlinDay(parseDbTime(String(a.sentAt))) === today
  ).length;
}