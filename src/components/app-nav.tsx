import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { brand } from "@/lib/brand";
import { getViewer } from "@/lib/viewer";

type Current = "dashboard" | "documents" | "new-campaign";

const links: { key: Current; href: string; label: string }[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard" },
  { key: "documents", href: "/documents", label: "Documents" },
  { key: "new-campaign", href: "/campaigns/new", label: "New campaign" },
];

async function Account() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return null;

  return (
    <div className="flex items-center gap-3">
      <span className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-full bg-mint font-bold text-ink"
        >
          {viewer.initial}
        </span>
        <span className="hidden max-w-48 truncate font-medium sm:inline">
          {viewer.name}
        </span>
      </span>
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="min-h-10 rounded-full border-2 border-white px-4 text-sm font-semibold hover:bg-white hover:text-ink"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

// The top bar for signed-in pages. Pass `current` to underline the active link.
export function AppNav({ current }: { current?: Current }) {
  return (
    <header className="border-b-[3px] border-ink bg-river text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 30 30"
              fill="none"
              className="size-7 stroke-mint"
              strokeWidth={2.6}
              strokeLinecap="round"
            >
              <path d="M3 9c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
              <path d="M3 15.5c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
              <path d="M3 22c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
            </svg>
            <span className="font-display text-xl font-extrabold tracking-tight">
              {brand.name}
            </span>
          </Link>

          <nav aria-label="App" className="flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            {links.map((l) => (
              <Link
                key={l.key}
                href={l.href}
                aria-current={current === l.key ? "page" : undefined}
                className={`underline-offset-8 hover:underline ${
                  current === l.key ? "underline decoration-mint decoration-4" : ""
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <Suspense fallback={<span aria-hidden="true" className="inline-block h-10 w-32" />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}