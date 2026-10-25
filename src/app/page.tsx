import Link from "next/link";
import { Suspense, cache } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { brand } from "@/lib/brand";
import { SignInCard } from "./sign-in-card";

/* ------------------------------------------------------------------ */
/* Who is looking at the page?                                         */
/* ------------------------------------------------------------------ */

type Viewer = { name: string; firstName: string; initial: string };

// cache() lets the nav and the hero card share one lookup per request.
const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = [meta.full_name, meta.name]
    .find((v): v is string => typeof v === "string" && v.trim().length > 0)
    ?.trim();

  const name = fullName ?? claims.email ?? "Your account";
  const firstName = fullName ? fullName.split(/\s+/)[0] : "";
  return {
    name,
    firstName,
    initial: (firstName || name).charAt(0).toUpperCase(),
  };
});

/* ------------------------------------------------------------------ */
/* Shared styles and content                                           */
/* ------------------------------------------------------------------ */

const pill =
  "inline-flex min-h-11 items-center rounded-full bg-mint px-5 font-semibold text-ink hover:bg-white";

const hardShadow =
  "shadow-[3px_3px_0_var(--color-ink)] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_var(--color-ink)]";

const checks = [
  "Your words and your structure, lightly adjusted",
  "Contact addresses taken only from the posting itself",
  "Nothing is sent until you approve that card and press Launch",
];

const steps = [
  {
    title: "Add your own documents",
    body: "Upload your base cover letter and your résumé. They are the only source of facts for every letter.",
  },
  {
    title: "Paste your postings",
    body: "Copy the postings you have collected, contact details included, with a line of --- between them. Company, address, contact, job title and reference number are read out for you.",
  },
  {
    title: "Review one card per company",
    body: "Your letter is lightly adjusted. A list shows exactly what changed. Edit anything you like.",
  },
  {
    title: "Approve and launch",
    body: "Each approved card is sent from your own Gmail with the letter as a PDF and your résumé attached.",
  },
];

const principles = [
  {
    title: "Nothing goes out unattended",
    body: "Every card needs your approval, and sending is a separate, deliberate click.",
  },
  {
    title: "Addresses come from the posting",
    body: "An email address is used only if it appears word for word in the text you pasted. No guessing, no scraping.",
  },
  {
    title: "Your facts, never invented ones",
    body: "A letter may only use what is in your own letter and résumé.",
  },
  {
    title: "A daily limit of 15",
    body: "Sending is capped each day, which keeps your mailbox from being flagged as spam.",
  },
];

function Check() {
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-full bg-mint"
    >
      <svg
        viewBox="0 0 18 18"
        fill="none"
        className="size-4 stroke-ink"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 9.5l3.2 3.2L14 5.8" />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Parts that depend on the signed-in user (rendered inside Suspense)  */
/* ------------------------------------------------------------------ */

async function NavAuth() {
  await connection();
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <a href="#signup" className={pill}>
        Sign in
      </a>
    );
  }

  return (
    <>
      <span className="inline-flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-full bg-mint font-bold text-ink"
        >
          {viewer.initial}
        </span>
        <span className="font-medium">{viewer.name}</span>
      </span>
      <Link href="/dashboard" className={pill}>
        Go to dashboard
      </Link>
    </>
  );
}

async function HeroCard() {
  await connection();
  const viewer = await getViewer();

  if (!viewer) return <SignInCard />;

  return (
    <section
      aria-labelledby="welcome-title"
      className="flex flex-col gap-5 rounded-3xl border-[3px] border-ink bg-white p-8 text-ink shadow-[8px_8px_0_var(--color-mint)]"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="welcome-title"
          className="font-display text-3xl font-extrabold leading-tight"
        >
          Welcome back{viewer.firstName ? `, ${viewer.firstName}` : ""}
        </h2>
        <p className="text-[15px] text-ink-soft">
          Your cards are right where you left them.
        </p>
      </div>
      <Link
        href="/dashboard"
        className={`flex min-h-12 items-center justify-center rounded-2xl border-2 border-ink bg-mint font-bold text-ink ${hardShadow}`}
      >
        Go to dashboard
      </Link>
      <Link
        href="/campaigns/new"
        className={`flex min-h-12 items-center justify-center rounded-2xl border-2 border-ink bg-white font-semibold ${hardShadow}`}
      >
        Start a new campaign
      </Link>
    </section>
  );
}

function HeroCardFallback() {
  return (
    <div
      aria-hidden="true"
      className="h-[540px] animate-pulse rounded-3xl border-[3px] border-white/30 bg-white/10"
    />
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

export default function Home() {
  return (
    <div id="top" className="scroll-smooth bg-pale font-sans text-ink">
      {/* ============ HERO (blue) ============ */}
      <div className="relative overflow-hidden bg-river text-white">
        {/* decoration */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 560"
          fill="none"
          className="pointer-events-none absolute -right-36 top-10 h-[560px] w-[560px] opacity-30"
        >
          <circle cx="280" cy="280" r="220" className="stroke-mint" strokeWidth={56} />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -left-16 bottom-24 h-56 w-56 opacity-20"
        >
          <circle cx="50" cy="50" r="50" className="fill-mint" />
        </svg>

        {/* nav */}
        <header className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-5">
          <a href="#top" className="flex items-center gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 30 30"
              fill="none"
              className="size-8 stroke-mint"
              strokeWidth={2.6}
              strokeLinecap="round"
            >
              <path d="M3 9c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
              <path d="M3 15.5c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
              <path d="M3 22c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
            </svg>
            <span className="font-display text-2xl font-extrabold tracking-tight">
              {brand.name}
            </span>
          </a>

          <nav
            aria-label="Main"
            className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px]"
          >
            <a href="#how" className="hover:underline">
              How it works
            </a>
            <a href="#principles" className="hover:underline">
              Principles
            </a>
            <Suspense
              fallback={<span aria-hidden="true" className="inline-block h-11 w-24" />}
            >
              <NavAuth />
            </Suspense>
          </nav>
        </header>

        {/* hero content */}
        <section className="relative z-10 mx-auto flex max-w-6xl flex-col gap-14 px-6 pb-12 pt-10 lg:flex-row lg:items-start lg:gap-16 lg:pt-16">
          {/* left: the pitch */}
          <div className="flex min-w-0 flex-1 flex-col gap-7">
            <p className="inline-flex w-fit -rotate-2 items-center gap-2 rounded-full border-2 border-ink bg-mint px-4 py-2 text-[15px] font-bold text-ink">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-ink">
                <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6L12 2z" />
              </svg>
              Nothing sends until you say so
            </p>

            <h1 className="font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Your own cover letter,{" "}
              <span className="text-mint">tuned for every posting.</span>
            </h1>

            <p className="max-w-xl text-xl leading-relaxed">
              Write one good letter. Toss in the postings you have collected.{" "}
              {brand.name} tweaks your letter for each company, and nothing
              leaves your Gmail until you say go.
            </p>

            <ul className="mt-2 flex flex-col gap-3 text-lg">
              {checks.map((text) => (
                <li key={text} className="flex items-center gap-3">
                  <Check />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* right: sign up / sign in, or welcome back */}
          <div className="w-full lg:max-w-md lg:shrink-0">
            <Suspense fallback={<HeroCardFallback />}>
              <HeroCard />
            </Suspense>
          </div>
        </section>

        {/* wave into the next section */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          className="relative z-10 block h-[70px] w-full sm:h-[90px]"
        >
          <path
            className="fill-mint"
            d="M0 40C180 90 360 0 540 40S900 90 1080 40 1300 10 1440 40V90H0Z"
          />
          <path
            className="fill-pale"
            d="M0 62C200 20 380 90 600 56S960 20 1140 60 1340 80 1440 56V90H0Z"
          />
        </svg>
      </div>

      {/* ============ HOW IT WORKS ============ */}
      <section id="how" className="bg-pale">
        <div className="mx-auto flex max-w-6xl flex-col gap-14 px-6 py-24">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              How it works
            </h2>
            <p className="text-lg text-ink-soft">
              Four steps from a pile of postings to applications you have
              actually read.
            </p>
          </div>

          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li
                key={step.title}
                className={`flex flex-col gap-3 rounded-3xl border-[3px] border-ink bg-white p-6 shadow-[6px_6px_0_var(--color-river)] ${
                  i % 2 === 0 ? "-rotate-1" : "rotate-1"
                }`}
              >
                <span className="grid size-12 place-items-center rounded-full border-2 border-ink bg-mint font-display text-2xl font-extrabold">
                  {i + 1}
                </span>
                <h3 className="text-xl font-bold">{step.title}</h3>
                <p className="text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>

          {/* sample card */}
          <div className="flex flex-col items-center gap-12 pt-4 lg:flex-row lg:gap-20">
            <div className="flex max-w-md flex-col gap-4">
              <h3 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                One card per employer. Everything in view.
              </h3>
              <p className="text-lg text-ink-soft">
                Address, subject, letter and email text sit together, next to
                the list of changes. You read it, fix it and approve it. Only
                then does Launch appear.
              </p>
            </div>

            <figure
              aria-label="Example application card"
              className="w-full max-w-lg rotate-1"
            >
              <div className="flex flex-col gap-4 rounded-3xl border-[3px] border-ink bg-white p-6 shadow-[8px_8px_0_var(--color-river)]">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="flex flex-col">
                    <span className="text-lg font-bold">Example GmbH</span>
                    <span className="text-[15px] text-ink-soft">
                      IT Administrator (m/w/d)
                    </span>
                  </div>
                  <span className="rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-sm font-bold">
                    Approved
                  </span>
                </div>

                <dl className="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1.5 border-t-2 border-ink/10 pt-4 text-sm">
                  <dt className="text-ink-soft">To</dt>
                  <dd>jobs@example.com</dd>
                  <dt className="text-ink-soft">Subject</dt>
                  <dd>Application: IT Administrator (Ref. 1042)</dd>
                </dl>

                <div className="flex flex-col gap-2 border-t-2 border-ink/10 pt-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                    What changed in your letter
                  </span>
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                    <li>Greeting now names the contact person from the posting</li>
                    <li>Company name and job title updated</li>
                    <li>One sentence added, taken from your résumé</li>
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <span className="rounded-xl border-2 border-ink px-4 py-2 text-sm font-semibold">
                    Preview PDF
                  </span>
                  <span className="rounded-xl border-2 border-ink bg-river px-5 py-2 text-sm font-semibold text-white">
                    Launch
                  </span>
                </div>
              </div>
            </figure>
          </div>
        </div>
      </section>

      {/* ============ PRINCIPLES ============ */}
      <section id="principles" className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-24">
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            You stay <span className="text-mint">in control</span> of every
            application
          </h2>

          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((p) => (
              <div
                key={p.title}
                className="flex flex-col gap-2 border-t-[3px] border-mint pt-5"
              >
                <h3 className="text-xl font-bold">{p.title}</h3>
                <p className="text-[#C9D8EA]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="bg-river text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-7 text-sm">
          <span>
            {brand.name} · {brand.description}
          </span>
          <span>Letters are written in English for now.</span>
        </div>
      </footer>
    </div>
  );
}