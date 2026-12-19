"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { use, useCallback, useState } from "react";
import { mutate } from "swr";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/lib/api";
import { useLocale, useT } from "@/lib/i18n";
import { apiKey, useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** The invitee's view of an invite: the organization, who invited them, Decline and Accept. */
export function InviteView({
  params,
}: {
  params: Promise<{ inviteId: string }>;
}) {
  const { inviteId } = use(params);
  const t = useT();
  const locale = useLocale();
  const send = useSend();
  const router = useRouter();
  // The emailed link carries `token`, which lets an account with another email take the invite.
  const token = useSearchParams().get("token");
  const options = token ? { query: { token } } : undefined;
  const { data, error } = useApi(api.invite({ inviteId }), options);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const answer = useCallback(
    async (action: "accept" | "decline") => {
      setPending(true);
      setFailed(false);
      const invite = api.invite({ inviteId });
      const answerOptions = token ? { query: { token } } : undefined;
      const res =
        action === "accept"
          ? await send(invite.accept.post(undefined, answerOptions))
          : await send(invite.decline.post(undefined, answerOptions));
      if (!res?.response.ok) {
        setPending(false);
        setFailed(true);
        return;
      }
      await mutate(apiKey(api.organization));
      router.replace(
        action === "accept"
          ? `/${(res.data as { organizationId: string }).organizationId}`
          : "/"
      );
    },
    [inviteId, token, router, send]
  );
  const accept = useCallback(() => answer("accept"), [answer]);
  const decline = useCallback(() => answer("decline"), [answer]);

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the invite."
        notFound="This invite is gone: it was answered, withdrawn or has expired."
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          {t("{name} invited you to", { name: data.invitedByName })}
        </CardDescription>
        <CardTitle className="text-xl">{data.organizationTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        {data.organizationDescription ? (
          <p>{data.organizationDescription}</p>
        ) : null}
        <p className="text-muted-foreground">
          {t("Members: {count}", { count: data.memberCount })}
        </p>
        <p className="text-muted-foreground">{t("You join as an admin.")}</p>
        <p className="text-muted-foreground">
          {t("Valid until {date}", {
            date: new Date(data.expiresAt).toLocaleString(locale),
          })}
        </p>
        {failed ? (
          <p className="text-destructive">{t("Could not answer the invite")}</p>
        ) : null}
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button disabled={pending} onClick={decline} variant="outline">
          {t("Decline")}
        </Button>
        <Button disabled={pending} onClick={accept}>
          {t("Accept")}
        </Button>
      </CardFooter>
    </Card>
  );
}
