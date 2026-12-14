"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useState } from "react";
import { mutate } from "swr";
import { PageStatus } from "@/components/page-status";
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
import type { Invite } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** The invitee's view of an invite: the workspace, who invited them, Decline and Accept. */
export function InviteView({
  params,
}: {
  params: Promise<{ inviteId: string }>;
}) {
  const { inviteId } = use(params);
  const t = useT();
  const send = useSend();
  const router = useRouter();
  const { data, error } = useApi<Invite>(`/api/invite/${inviteId}`);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const answer = useCallback(
    async (action: "accept" | "decline") => {
      setPending(true);
      setFailed(false);
      const res = await send("POST", `/api/invite/${inviteId}/${action}`);
      if (!res?.ok) {
        setPending(false);
        setFailed(true);
        return;
      }
      await mutate("/api/workspace");
      router.replace(
        action === "accept"
          ? `/${((await res.json()) as { workspaceId: string }).workspaceId}`
          : "/"
      );
    },
    [inviteId, router, send]
  );
  const accept = useCallback(() => answer("accept"), [answer]);
  const decline = useCallback(() => answer("decline"), [answer]);

  if (error?.status === 403) {
    return (
      <PageStatus>
        {t("Confirm your email to see this invite: open the link we sent you.")}
      </PageStatus>
    );
  }
  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the invite."
        notFound="This invite is gone: it was answered or withdrawn."
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          {t("{name} invited you to", { name: data.invitedByName })}
        </CardDescription>
        <CardTitle className="text-xl">{data.workspaceTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        {data.workspaceDescription ? <p>{data.workspaceDescription}</p> : null}
        <p className="text-muted-foreground">
          {t("Members: {count}", { count: data.memberCount })}
        </p>
        <p className="text-muted-foreground">{t("You join as an admin.")}</p>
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
