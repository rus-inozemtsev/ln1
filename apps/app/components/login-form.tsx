"use client";

import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent, MouseEvent } from "react";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect";
import { useT } from "@/lib/i18n";
import { nextPath } from "@/lib/next-path";
import { oauthQuery } from "@/lib/oauth-query";

export function LoginForm({
  mode,
  className,
  ...props
}: React.ComponentProps<"div"> & { mode: "signin" | "signup" }) {
  const router = useRouter();
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";
  const otherPage = isSignup ? "/signin" : "/signup";

  let submitLabel = isSignup ? t("Sign up") : t("Login");
  if (pending) {
    submitLabel = t("Please wait…");
  }

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setError(null);
      const form = new FormData(e.currentTarget);
      const body = isSignup
        ? {
            name: form.get("name"),
            email: form.get("email"),
            password: form.get("password"),
          }
        : { email: form.get("email"), password: form.get("password") };

      const res = await fetch(
        `/api/auth/${isSignup ? "sign-up" : "sign-in"}/email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...body,
            // The confirmation link comes back here too, e.g. to an invite.
            callbackURL: nextPath(),
            oauth_query: oauthQuery() ?? undefined,
          }),
        }
      );

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message ?? t("Something went wrong"));
        setPending(false);
        return;
      }
      if (followOAuthRedirect(data)) {
        return;
      }
      router.replace(nextPath());
      router.refresh();
    },
    [isSignup, router, t]
  );

  const socialSignIn = useCallback(
    async (provider: "github" | "google") => {
      setPending(true);
      setError(null);
      const res = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          callbackURL: nextPath(),
          oauth_query: oauthQuery() ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!(res.ok && data?.url)) {
        setError(data?.message ?? t("Something went wrong"));
        setPending(false);
        return;
      }
      window.location.href = data.url;
    },
    [t]
  );
  const githubSignIn = useCallback(
    () => socialSignIn("github"),
    [socialSignIn]
  );
  const googleSignIn = useCallback(
    () => socialSignIn("google"),
    [socialSignIn]
  );
  // Keep the OAuth request and `next`, so signing up instead of in still finishes them.
  const toOtherPage = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      const query = window.location.search.slice(1);
      if (!query) {
        return;
      }
      e.preventDefault();
      router.push(`${otherPage}?${query}`);
    },
    [otherPage, router]
  );

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {isSignup ? t("Create an account") : t("Welcome back")}
          </CardTitle>
          <CardDescription>
            {isSignup
              ? t("Sign up with your email")
              : t("Login with your email")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit}>
            <FieldGroup>
              <Field className="grid grid-cols-2 gap-2">
                <Button
                  disabled={pending}
                  onClick={githubSignIn}
                  type="button"
                  variant="outline"
                >
                  <svg
                    aria-hidden="true"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />
                  </svg>
                  GitHub
                </Button>
                <Button
                  disabled={pending}
                  onClick={googleSignIn}
                  type="button"
                  variant="outline"
                >
                  <svg
                    aria-hidden="true"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.14 1.14-2.92 2.39-6.05 2.39-4.82 0-8.59-3.89-8.59-8.71s3.77-8.71 8.59-8.71c2.6 0 4.5 1.03 5.9 2.34l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.26-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.66 0-.76-.05-1.47-.17-2.06z" />
                  </svg>
                  Google
                </Button>
              </Field>
              {isSignup && (
                <Field>
                  <FieldLabel htmlFor="name">{t("Full name")}</FieldLabel>
                  <Input autoComplete="name" id="name" name="name" required />
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="email">{t("Email")}</FieldLabel>
                <Input
                  autoComplete="email"
                  id="email"
                  name="email"
                  placeholder="m@example.com"
                  required
                  type="email"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">{t("Password")}</FieldLabel>
                <Input
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  id="password"
                  minLength={8}
                  name="password"
                  required
                  type="password"
                />
              </Field>
              {error ? <FieldError>{error}</FieldError> : null}
              <Field>
                <Button disabled={pending} type="submit">
                  {submitLabel}
                </Button>
                <FieldDescription className="text-center">
                  {isSignup
                    ? t("Already have an account?")
                    : t("Don't have an account?")}{" "}
                  <Link href={otherPage} onClick={toOtherPage}>
                    {isSignup ? t("Login") : t("Sign up")}
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
