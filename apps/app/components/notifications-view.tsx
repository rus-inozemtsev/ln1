"use client";

import { use, useEffect } from "react";
import Link from "next/link";
import { mutate } from "swr";
import { PageStatus } from "@/components/page-status";
import type { Notification } from "@/lib/api-types";
import { useLocale, useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";

const LABELS: Record<Notification["type"], string> = {
  issue_created: "New issue: {title}",
  comment_created: "New comment on {title}",
};

/**
 * Notifications of a team, of a workspace (no `teamId`) or, with `personal`, of every workspace.
 * Opening the list marks what it shows as read; unread ones keep their dot until the next load.
 */
export function NotificationsView({
  params,
  personal = false,
}: {
  params: Promise<{ workspaceId: string; teamId?: string }>;
  personal?: boolean;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const locale = useLocale();
  const scope: Record<string, string> = personal ? {} : teamId ? { teamId } : { workspaceId };
  const query = new URLSearchParams(scope).toString();
  const { data, error } = useApi<Notification[]>(`/api/notification?${query}`, {
    revalidateOnFocus: false,
  });
  const loaded = data !== undefined;

  useEffect(() => {
    if (!loaded) return;
    void fetch("/api/notification/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scope),
    }).then(() => mutate("/api/notification/unread"));
    // `scope` is rebuilt each render; `query` is its stable form.
  }, [loaded, query]);

  let body;
  if (error) body = <PageStatus>{t("Could not load notifications.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else if (data.length === 0) body = <PageStatus>{t("No notifications yet.")}</PageStatus>;
  else
    body = (
      <ul className="flex flex-col">
        {data.map((n) => {
          const where = [personal && n.workspaceTitle, !teamId && n.teamTitle]
            .filter(Boolean)
            .join(" · ");
          const content = (
            <>
              <span
                aria-label={n.readAt ? undefined : t("Unread")}
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  n.readAt ? "bg-transparent" : "bg-orange-500",
                )}
              />
              <span className="flex-1 truncate">{t(LABELS[n.type], { title: n.title })}</span>
              <span className="flex shrink-0 gap-3 text-xs text-muted-foreground">
                {where && <span>{where}</span>}
                <time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString(locale)}</time>
              </span>
            </>
          );
          const className = cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm",
            !n.readAt && "font-medium",
          );
          return (
            <li key={n.id}>
              {n.url ? (
                <Link href={n.url} className={cn(className, "hover:bg-muted")}>
                  {content}
                </Link>
              ) : (
                <div className={className}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Notifications") }]} />
      {body}
    </div>
  );
}
