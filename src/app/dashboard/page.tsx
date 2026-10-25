import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppNav } from "@/components/app-nav";
import { ensureUser } from "@/lib/ensureUser";
import { getViewer } from "@/lib/viewer";
import { DAILY_CAP, countSentToday } from "@/lib/sendLimit";
import { db } from "@/prisma/db";

/* ------------------------------------------------------------------ */
/* Small helpers and pieces                                            */
/* ------------------------------------------------------------------ */

const hardShadow =
  "shadow-[3px_3px_0_var(--color-ink)] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_var(--color-ink)]";

// createdAt comes back as text like "2026-10-23 14:05:01.123+00".
function formatDate(value: unknown) {
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: string | number;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border-2 border-ink bg-white p-5 shadow-[4px_4px_0_var(--color-river)]">
      <span className="text-sm font-semibold text-ink-soft">{label}</span>
      <span className="font-display text-4xl font-extrabold leading-none">{value}</span>
      {children}
    </div>
  );
}

function SetupStep({
  done,
  label,
  href,
  action,
}: {
  done: boolean;
  label: string;
  href: string;
  action: string;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span
        aria-hidden="true"
        className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink ${
          done ? "bg-white" : "bg-transparent"
        }`}
      >
        {done && (
          <svg
            viewBox="0 0 18 18"
            fill="none"
            className="size-4 stroke-ink"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 9.5l3.2 3.2L14 5.8" />
          </svg>
        )}
      </span>
      <span className={done ? "font-medium" : "font-bold"}>{label}</span>
      {done ? (
        <span className="text-sm">Done</span>
      ) : (
        <a href={href} className="text-sm font-bold underline underline-offset-4">
          {action}
        </a>
      )}
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-8">
      <div className="h-20 rounded-2xl bg-ink/10" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-28 rounded-2xl bg-ink/10" />
        <div className="h-28 rounded-2xl bg-ink/10" />
        <div className="h-28 rounded-2xl bg-ink/10" />
        <div className="h-28 rounded-2xl bg-ink/10" />
      </div>
      <div className="h-40 rounded-2xl bg-ink/10" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The page content (needs the signed-in user, so it runs per request) */
/* ------------------------------------------------------------------ */

async function DashboardContent() {
  await connection(); // request-time rendering
  const viewer = await getViewer();
  if (!viewer) return null;

  if (viewer.email) await ensureUser(viewer.id, viewer.email);

  const userId = viewer.id;
  const campaigns = await db.orm.public.Campaign
    .where({ userId })
    .orderBy((c) => c.createdAt.desc())
    .all();
  const apps = await db.orm.public.Application.where({ userId }).all();
  const docs = await db.orm.public.Document.where({ userId }).all();
  const gmail = await db.orm.public.GoogleConnection.where({ userId }).first();

  const countStatus = (status: string) =>
    apps.filter((a) => String(a.status) === status).length;
  const approved = countStatus("APPROVED");
  const sent = countStatus("SENT");
  const sentToday = countSentToday(apps);
  const todayPct = Math.min(100, Math.round((sentToday / DAILY_CAP) * 100));

  const hasLetter = docs.some((d) => String(d.type) === "COVER_LETTER");
  const hasResume = docs.some((d) => String(d.type) === "RESUME");
  const setupDone = hasLetter && hasResume && !!gmail;

  return (
    <>
      {/* greeting */}
      <section className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            {viewer.firstName ? `Hi ${viewer.firstName}` : "Welcome back"}
          </h1>
          <p className="text-lg text-ink-soft">
            Here is where your applications stand.
          </p>
          {gmail ? (
            <p className="text-sm text-ink-soft">
              Sending from <span className="font-semibold text-ink">{gmail.email}</span>
              {" · "}
              <a href="/api/gmail/connect" className="font-semibold underline underline-offset-4">
                Reconnect
              </a>
            </p>
          ) : null}
        </div>
        <Link
          href="/campaigns/new"
          className={`inline-flex min-h-12 items-center rounded-2xl border-2 border-ink bg-mint px-6 font-bold ${hardShadow}`}
        >
          New campaign
        </Link>
      </section>

      {/* numbers */}
      <section aria-label="Totals" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Cards" value={apps.length} />
        <Tile label="Ready to launch" value={approved} />
        <Tile label="Sent" value={sent} />
        <Tile label="Sent today" value={`${sentToday} of ${DAILY_CAP}`}>
          <div
            role="progressbar"
            aria-label="Share of today's sending limit used"
            aria-valuemin={0}
            aria-valuemax={DAILY_CAP}
            aria-valuenow={sentToday}
            className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-white"
          >
            <div className="h-full bg-mint" style={{ width: `${todayPct}%` }} />
          </div>
        </Tile>
      </section>

      {/* setup checklist, only until everything is done */}
      {!setupDone && (
        <section
          aria-labelledby="setup-title"
          className="flex flex-col gap-4 rounded-3xl border-[3px] border-ink bg-mint p-6 text-ink"
        >
          <h2 id="setup-title" className="font-display text-2xl font-extrabold">
            Finish setting up
          </h2>
          <ul className="flex flex-col gap-3">
            <SetupStep
              done={hasLetter}
              label="Upload your base cover letter"
              href="/documents"
              action="Go to documents"
            />
            <SetupStep
              done={hasResume}
              label="Upload your résumé"
              href="/documents"
              action="Go to documents"
            />
            <SetupStep
              done={!!gmail}
              label="Connect your Gmail"
              href="/api/gmail/connect"
              action="Connect"
            />
          </ul>
        </section>
      )}

      {/* campaigns */}
      <section aria-labelledby="campaigns-title" className="flex flex-col gap-4">
        <h2
          id="campaigns-title"
          className="font-display text-3xl font-extrabold tracking-tight"
        >
          Your campaigns
        </h2>

        {campaigns.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-3xl border-2 border-dashed border-ink bg-white p-8">
            <p className="max-w-md text-lg">
              Nothing here yet. Paste a few job postings and your first cards
              will show up.
            </p>
            <Link
              href="/campaigns/new"
              className={`inline-flex min-h-12 items-center rounded-2xl border-2 border-ink bg-mint px-6 font-bold ${hardShadow}`}
            >
              Start your first campaign
            </Link>
          </div>
        ) : (
          <ul className="grid gap-4">
            {campaigns.map((c) => {
              const mine = apps.filter((a) => a.campaignId === c.id);
              const cardsApproved = mine.filter(
                (a) => String(a.status) === "APPROVED"
              ).length;
              const cardsSent = mine.filter(
                (a) => String(a.status) === "SENT"
              ).length;
              const needLetters = mine.filter((a) => !a.letterText).length;

              return (
                <li
                  key={c.id}
                  className="relative flex flex-col gap-3 rounded-2xl border-2 border-ink bg-white p-5 shadow-[4px_4px_0_var(--color-river)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--color-river)]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <Link
                      href={`/campaigns/${c.id}`}
                      className="text-xl font-bold after:absolute after:inset-0 after:content-['']"
                    >
                      {c.name}
                    </Link>
                    <span className="text-sm text-ink-soft">
                      {formatDate(c.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-sm font-semibold">
                    <span className="rounded-full border-2 border-ink bg-white px-3 py-0.5">
                      {plural(mine.length, "card", "cards")}
                    </span>
                    <span className="rounded-full border-2 border-ink bg-mint px-3 py-0.5">
                      {cardsApproved} approved
                    </span>
                    <span className="rounded-full border-2 border-ink bg-river px-3 py-0.5 text-white">
                      {cardsSent} sent
                    </span>
                    {needLetters > 0 && (
                      <span className="rounded-full border-2 border-dashed border-ink px-3 py-0.5 text-ink-soft">
                        {plural(needLetters, "card needs", "cards need")} a letter
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-pale font-sans text-ink">
      <AppNav current="dashboard" />
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-10">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}