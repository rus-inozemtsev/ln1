"use client";

import { UnlinkIcon } from "lucide-react";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { TelegramSettings } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { PageHeader } from "@/components/page-header";

/** Links and unlinks the Telegram chat of a workspace (no `teamId`) or of a team. */
export function TelegramChatView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId?: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const router = useRouter();
  const t = useT();
  const url = teamId
    ? `/api/workspace/${workspaceId}/team/${teamId}/telegram`
    : `/api/workspace/${workspaceId}/telegram`;
  const settingsUrl = teamId ? `/${workspaceId}/${teamId}/settings` : `/${workspaceId}/settings`;
  // After "Link" is clicked, poll until the bot reports the chat.
  const [waiting, setWaiting] = useState(false);
  const { data, error, notFound, mutate } = useApi<TelegramSettings>(url, {
    refreshInterval: (latest) => (waiting && !latest?.chat ? 3000 : 0),
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function send(method: "POST" | "DELETE", path: string) {
    const res = await fetch(path, { method });
    if (res.status === 401) router.replace("/signin");
    return res;
  }

  async function onLink() {
    // Opened before the request, so the browser does not block it as a popup.
    const tab = window.open("", "_blank");
    setPending(true);
    setActionError(null);
    try {
      const res = await send("POST", `${url}/link`);
      if (!res.ok) throw new Error();
      const { url: link } = (await res.json()) as { url: string };
      if (tab) tab.location.href = link;
      else window.location.href = link;
      setWaiting(true);
    } catch {
      tab?.close();
      setActionError(t("Could not create a link"));
    } finally {
      setPending(false);
    }
  }

  async function onUnlink() {
    setPending(true);
    setActionError(null);
    try {
      const res = await send("DELETE", url);
      if (!res.ok) throw new Error();
      setWaiting(false);
      setConfirmOpen(false);
      await mutate();
    } catch {
      setActionError(t("Could not unlink the chat"));
    } finally {
      setPending(false);
    }
  }

  let body;
  if (notFound) body = <PageStatus>{t("Not found.")}</PageStatus>;
  else if (error) body = <PageStatus>{t("Could not load the Telegram chat.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else if (!data.canManage)
    body = (
      <div className="flex flex-col gap-2 text-sm">
        <p>{data.chat ? data.chat.title : t("No chat linked")}</p>
        <p className="text-muted-foreground">{t("Only workspace admins can change this")}</p>
      </div>
    );
  else if (data.chat)
    body = (
      <div className="flex items-center justify-between gap-4 rounded-lg px-3 py-1 text-sm hover:bg-muted">
        <span className="truncate font-medium">{data.chat.title}</span>
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
              />
            }
          >
            <UnlinkIcon />
            {t("Unlink")}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("Unlink chat")}</DialogTitle>
              <DialogDescription>
                {t("Unlink “{title}”? The bot will leave the group.", { title: data.chat.title })}
              </DialogDescription>
            </DialogHeader>
            {actionError && <p className="text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" type="button" />}>
                {t("Cancel")}
              </DialogClose>
              <Button variant="destructive" onClick={onUnlink} disabled={pending}>
                {t("Unlink")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  else
    body = (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">
          {t(
            "Link a Telegram group so the ln1 bot can work in it. Telegram will ask which group to add the bot to.",
          )}
        </p>
        <Button onClick={onLink} disabled={pending}>
          {t("Link Telegram chat")}
        </Button>
        {waiting && <p className="text-muted-foreground">{t("Waiting for Telegram…")}</p>}
        {actionError && <p className="text-destructive">{actionError}</p>}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Settings"), href: settingsUrl }, { title: "Telegram" }]} />
      {body}
    </div>
  );
}
