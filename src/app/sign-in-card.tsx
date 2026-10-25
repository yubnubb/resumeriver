"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "sending" | "sent" | "error";

const hardShadow =
  "shadow-[3px_3px_0_var(--color-ink)] transition hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_var(--color-ink)] disabled:opacity-60";

export function SignInCard() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [googleBusy, setGoogleBusy] = useState(false);

  const callbackUrl = () => `${window.location.origin}/auth/callback`;

  async function sendLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;

    setStatus("sending");
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: callbackUrl() },
    });

    if (error) {
      console.error("signInWithOtp failed:", error.message);
      setStatus("error");
      setMessage("Could not send the link. Please wait a minute and try again.");
      return;
    }
    setStatus("sent");
    setMessage(`Check your inbox. We sent a sign-in link to ${address}.`);
  }

  async function continueWithGoogle() {
    setGoogleBusy(true);
    setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      console.error("signInWithOAuth failed:", error.message);
      setGoogleBusy(false);
      setStatus("error");
      setMessage("Google sign-in is not available right now.");
    }
    // On success the browser is redirected to Google, so there is nothing more to do.
  }

  return (
    <section
      id="signup"
      aria-labelledby="signup-title"
      className="flex flex-col gap-5 rounded-3xl border-[3px] border-ink bg-white p-8 text-ink shadow-[8px_8px_0_var(--color-mint)]"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="signup-title"
          className="font-display text-3xl font-extrabold leading-tight"
        >
          Jump in. Create an account or sign in.
        </h2>
        <p className="text-[15px] text-ink-soft">No password to remember.</p>
      </div>

      <button
        type="button"
        onClick={continueWithGoogle}
        disabled={googleBusy}
        className={`flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-white font-semibold ${hardShadow}`}
      >
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        {googleBusy ? "Opening Google…" : "Continue with Google"}
      </button>

      <div className="flex items-center gap-3 text-sm text-ink-soft">
        <span className="h-0.5 flex-1 bg-ink/15" />
        or use your email
        <span className="h-0.5 flex-1 bg-ink/15" />
      </div>

      <form onSubmit={sendLink} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-sm font-semibold">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-12 w-full rounded-2xl border-2 border-ink bg-white px-4 text-base placeholder:text-ink-soft/70"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className={`min-h-12 w-full rounded-2xl border-2 border-ink bg-mint font-bold text-ink ${hardShadow}`}
        >
          {status === "sending" ? "Sending…" : "Email me a sign-in link"}
        </button>
      </form>

      <p
        role="status"
        className={
          status === "error"
            ? "text-sm font-medium text-red-700"
            : "text-sm font-medium text-ink"
        }
      >
        {message}
      </p>

      <p className="text-sm text-ink-soft">
        New here? The first sign-in creates your account. We send a one-time
        link, nothing else.
      </p>
    </section>
  );
}