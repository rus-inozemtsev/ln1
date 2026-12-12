"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useT } from "@/lib/i18n"
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect"
import { oauthQuery } from "@/lib/oauth-query"

export function LoginForm({
  mode,
  className,
  ...props
}: React.ComponentProps<"div"> & { mode: "signin" | "signup" }) {
  const router = useRouter()
  const t = useT()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const isSignup = mode === "signup"
  const otherPage = isSignup ? "/signin" : "/signup"

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const form = new FormData(e.currentTarget)
    const body = isSignup
      ? { name: form.get("name"), email: form.get("email"), password: form.get("password") }
      : { email: form.get("email"), password: form.get("password") }

    const res = await fetch(`/api/auth/${isSignup ? "sign-up" : "sign-in"}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, oauth_query: oauthQuery() ?? undefined }),
    })

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      setError(data?.message ?? t("Something went wrong"))
      setPending(false)
      return
    }
    if (followOAuthRedirect(data)) return
    router.replace("/")
    router.refresh()
  }

  async function socialSignIn(provider: "github" | "google") {
    setPending(true)
    setError(null)
    const res = await fetch("/api/auth/sign-in/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, callbackURL: "/", oauth_query: oauthQuery() ?? undefined }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.url) {
      setError(data?.message ?? t("Something went wrong"))
      setPending(false)
      return
    }
    window.location.href = data.url
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {isSignup ? t("Create an account") : t("Welcome back")}
          </CardTitle>
          <CardDescription>
            {isSignup ? t("Sign up with your email") : t("Login with your email")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit}>
            <FieldGroup>
              <Field className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" disabled={pending} onClick={() => socialSignIn("github")}>
                  GitHub
                </Button>
                <Button type="button" variant="outline" disabled={pending} onClick={() => socialSignIn("google")}>
                  Google
                </Button>
              </Field>
              {isSignup && (
                <Field>
                  <FieldLabel htmlFor="name">{t("Full name")}</FieldLabel>
                  <Input id="name" name="name" required autoComplete="name" />
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="email">{t("Email")}</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  autoComplete="email"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">{t("Password")}</FieldLabel>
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
                  {pending ? t("Please wait…") : isSignup ? t("Sign up") : t("Login")}
                </Button>
                <FieldDescription className="text-center">
                  {isSignup ? t("Already have an account?") : t("Don't have an account?")}{" "}
                  <Link
                    href={otherPage}
                    // Keep the OAuth request so signing up instead of in still finishes it.
                    onClick={(e) => {
                      const query = oauthQuery()
                      if (!query) return
                      e.preventDefault()
                      router.push(`${otherPage}?${query}`)
                    }}
                  >
                    {isSignup ? t("Login") : t("Sign up")}
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
