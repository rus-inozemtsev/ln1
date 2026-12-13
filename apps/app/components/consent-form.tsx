"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect";
import { oauthQuery } from "@/lib/oauth-query";

/** Where the authorization response goes: the host, or the whole URI for native app schemes. */
function redirectTarget(uri: string | null) {
  if (!uri) return null;
  try {
    return new URL(uri).host || uri;
  } catch {
    return uri;
  }
}

/** Consent screen for an OAuth client (e.g. an MCP client) asking to access the account. */
export function ConsentForm() {
  const params = useSearchParams();
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const scopes = (params.get("scope") ?? "").split(" ").filter(Boolean);

  async function decide(accept: boolean) {
    setPending(true);
    setError(null);
    const res = await fetch("/api/auth/oauth2/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accept, oauth_query: oauthQuery() }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && followOAuthRedirect(data)) return;
    setError(data?.message ?? t("Something went wrong"));
    setPending(false);
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl font-semibold">{t("Allow access?")}</h1>
        <p className="text-sm">
          {t("An application wants to access your LN1 account. After you allow it, it is sent to")}{" "}
          <span className="font-medium">
            {redirectTarget(params.get("redirect_uri")) ?? t("unknown")}
          </span>
          .
        </p>
        <p className="text-sm text-muted-foreground break-all">
          {t("Client ID: {id}", { id: params.get("client_id") ?? "" })}
        </p>
        {scopes.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("Requested scopes: {scopes}", { scopes: scopes.join(", ") })}
          </p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button onClick={() => decide(true)} disabled={pending}>
            {t("Allow")}
          </Button>
          <Button variant="outline" onClick={() => decide(false)} disabled={pending}>
            {t("Deny")}
          </Button>
        </div>
      </div>
    </main>
  );
}
