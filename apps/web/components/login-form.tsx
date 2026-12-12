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
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect"
import { oauthQuery } from "@/lib/oauth-query"

export function LoginForm({
  mode,
  className,
  ...props
}: React.ComponentProps<"div"> & { mode: "signin" | "signup" }) {
  const router = useRouter()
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
      setError(data?.message ?? "Something went wrong")
      setPending(false)
      return
    }
    if (followOAuthRedirect(data)) return
    router.replace("/")
    router.refresh()
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {isSignup ? "Create an account" : "Welcome back"}
          </CardTitle>
          <CardDescription>
            {isSignup ? "Sign up with your email" : "Login with your email"}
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
                  {pending ? "Please wait…" : isSignup ? "Sign up" : "Login"}
                </Button>
                <FieldDescription className="text-center">
                  {isSignup ? "Already have an account? " : "Don't have an account? "}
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
                    {isSignup ? "Login" : "Sign up"}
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
