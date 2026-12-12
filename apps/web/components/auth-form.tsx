"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect";
import { oauthQuery } from "@/lib/oauth-query";

type Mode = "signin" | "signup";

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
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <span className="self-center font-medium">LN1</span>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">{isSignup ? "Create account" : "Welcome back"}</CardTitle>
            <CardDescription>
              {isSignup ? "Sign up with your email" : "Sign in with your email"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit}>
              <FieldGroup>
                {isSignup && (
                  <Field>
                    <FieldLabel htmlFor="name">Name</FieldLabel>
                    <Input id="name" name="name" required autoComplete="name" />
                  </Field>
                )}
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" name="email" type="email" placeholder="m@example.com" required autoComplete="email" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                  />
                </Field>
                {error && <FieldError>{error}</FieldError>}
                <Field>
                  <Button type="submit" disabled={pending}>
                    {pending ? "Please wait…" : isSignup ? "Sign up" : "Sign in"}
                  </Button>
                  <FieldDescription className="text-center">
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
                    >
                      {isSignup ? "Sign in" : "Sign up"}
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
