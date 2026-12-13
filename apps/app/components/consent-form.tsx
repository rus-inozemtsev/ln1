"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { followOAuthRedirect } from "@/lib/follow-oauth-redirect";
import { useT } from "@/lib/i18n";
import { oauthQuery } from "@/lib/oauth-query";

/** Where the authorization response goes: the host, or the whole URI for native app schemes. */
function redirectTarget(uri: string | null) {
  if (!uri) {
    return null;
  }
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

  const decide = useCallback(
    async (accept: boolean) => {
      setPending(true);
      setError(null);
      const res = await fetch("/api/auth/oauth2/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept, oauth_query: oauthQuery() }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && followOAuthRedirect(data)) {
        return;
      }
      setError(data?.message ?? t("Something went wrong"));
      setPending(false);
    },
    [t]
  );
  const allow = useCallback(() => decide(true), [decide]);
  const deny = useCallback(() => decide(false), [decide]);

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-2xl font-semibold">{t("Allow access?")}</h1>
        <p className="text-sm">
          {t(
            "An application wants to access your LN1 account. After you allow it, it is sent to"
          )}{" "}
          <span className="font-medium">
            {redirectTarget(params.get("redirect_uri")) ?? t("unknown")}
          </span>
          .
        </p>
        <p className="text-muted-foreground text-sm break-all">
          {t("Client ID: {id}", { id: params.get("client_id") ?? "" })}
        </p>
        {scopes.length > 0 && (
          <p className="text-muted-foreground text-sm">
            {t("Requested scopes: {scopes}", { scopes: scopes.join(", ") })}
          </p>
        )}
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <div className="flex gap-2">
          <Button disabled={pending} onClick={allow}>
            {t("Allow")}
          </Button>
          <Button disabled={pending} onClick={deny} variant="outline">
            {t("Deny")}
          </Button>
        </div>
      </div>
    </main>
  );
}
