"use client";

import { UnlinkIcon } from "lucide-react";
import type { ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import type { TelegramSettings } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** Links and unlinks the Telegram chat of a workspace (no `teamId`) or of a team. */
export function TelegramChatView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId?: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const send = useSend();
  const t = useT();
  const url = teamId
    ? `/api/workspace/${workspaceId}/team/${teamId}/telegram`
    : `/api/workspace/${workspaceId}/telegram`;
  const settingsUrl = teamId
    ? `/${workspaceId}/${teamId}/settings`
    : `/${workspaceId}/settings`;
  // After "Link" is clicked, poll until the bot reports the chat.
  const [waiting, setWaiting] = useState(false);
  const { data, error, mutate } = useApi<TelegramSettings>(url, {
    refreshInterval: (latest) => (waiting && !latest?.chat ? 3000 : 0),
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onLink = useCallback(async () => {
    // Opened before the request, so the browser does not block it as a popup.
    const tab = window.open("", "_blank");
    setPending(true);
    setActionError(null);
    try {
      const res = await send("POST", `${url}/link`);
      if (!res?.ok) {
        throw new Error(`Link request failed: ${res?.status}`);
      }
      const { url: link } = (await res.json()) as { url: string };
      if (tab) {
        tab.location.href = link;
      } else {
        window.location.href = link;
      }
      setWaiting(true);
    } catch {
      tab?.close();
      setActionError(t("Could not create a link"));
    } finally {
      setPending(false);
    }
  }, [send, t, url]);

  const onUnlink = useCallback(async () => {
    const res = await send("DELETE", url);
    if (!res?.ok) {
      return t("Could not unlink the chat");
    }
    setWaiting(false);
    void mutate();
  }, [mutate, send, t, url]);

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load the Telegram chat."
        notFound="Not found."
      />
    );
  } else if (!data.canManage) {
    body = (
      <div className="flex flex-col gap-2 text-sm">
        <p>{data.chat ? data.chat.title : t("No chat linked")}</p>
        <p className="text-muted-foreground">
          {t("Only workspace admins can change this")}
        </p>
      </div>
    );
  } else if (data.chat) {
    body = (
      <div className="hover:bg-muted flex items-center justify-between gap-4 rounded-lg px-3 py-1 text-sm">
        <span className="truncate font-medium">{data.chat.title}</span>
        <FormDialog
          description={t("Unlink “{title}”? The bot will leave the group.", {
            title: data.chat.title,
          })}
          destructive
          onSubmit={onUnlink}
          pendingLabel={t("Unlink")}
          submitLabel={t("Unlink")}
          title={t("Unlink chat")}
          trigger={
            <>
              <UnlinkIcon />
              {t("Unlink")}
            </>
          }
        />
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">
          {t(
            "Link a Telegram group so the ln1 bot can work in it. Telegram will ask which group to add the bot to."
          )}
        </p>
        <Button disabled={pending} onClick={onLink}>
          {t("Link Telegram chat")}
        </Button>
        {waiting ? (
          <p className="text-muted-foreground">{t("Waiting for Telegram…")}</p>
        ) : null}
        {actionError ? <p className="text-destructive">{actionError}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: t("Settings"), href: settingsUrl },
          { title: "Telegram" },
        ]}
      />
      {body}
    </div>
  );
}
