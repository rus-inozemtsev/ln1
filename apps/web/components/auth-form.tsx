"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect";
import { oauthQuery } from "@/lib/oauth-query";

type Mode = "signin" | "signup";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const body = isSignup
      ? { name: form.get("name"), email: form.get("email"), password: form.get("password") }
      : { email: form.get("email"), password: form.get("password") };

    const res = await fetch(`/api/auth/${isSignup ? "sign-up" : "sign-in"}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, oauth_query: oauthQuery() ?? undefined }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.message ?? "Something went wrong");
      setPending(false);
      return;
    }
    if (followOAuthRedirect(data)) return;
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl font-semibold">{isSignup ? "Create account" : "Sign in"}</h1>
        {isSignup && (
          <label className="flex flex-col gap-1.5 text-sm">
            Name
            <input name="name" required autoComplete="name" className={inputClass} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm">
          Email
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignup ? "new-password" : "current-password"}
            className={inputClass}
          />
        </label>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Please wait…" : isSignup ? "Sign up" : "Sign in"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {isSignup ? "Already have an account? " : "No account? "}
          <Link
            href={isSignup ? "/signin" : "/signup"}
            // Keep the OAuth request so signing up instead of in still finishes it.
            onClick={(e) => {
              const query = oauthQuery();
              if (!query) return;
              e.preventDefault();
              router.push(`${isSignup ? "/signin" : "/signup"}?${query}`);
            }}
            className="underline"
          >
            {isSignup ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </form>
    </main>
  );
}
