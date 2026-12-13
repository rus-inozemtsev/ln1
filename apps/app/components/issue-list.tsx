"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { SortableList } from "@/components/sortable-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import type { IssueSummary, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

type Row = IssueSummary & { teamTitle?: string };

/**
 * Issues as dense rows linking to each issue. Given a team's `statuses`, rows are grouped by them;
 * without (issues of many teams, each with its own statuses) it's one flat list. With `onChange` (one team's issues only, since the
 * order is per team) rows are reorderable within their group: `onChange(next)` applies the new order
 * locally, `onRevert` reloads after a failed save.
 */
export function IssueList<T extends Row>({
  workspaceId,
  issues,
  statuses,
  showTeam = false,
  onChange,
  onRevert,
}: {
  workspaceId: string;
  issues: T[];
  statuses?: Status[];
  showTeam?: boolean;
  onChange?: (next: T[]) => void;
  onRevert?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const t = useT();

  const groups = new Map<string, T[]>(statuses?.map((s) => [s.title, []]));
  if (statuses)
    for (const issue of issues) {
      const key = issue.statusTitle ?? "";
      groups.set(key, [...(groups.get(key) ?? []), issue]);
    }

  const row = (issue: Row) => (
    <Link
      href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
      className="flex min-w-0 items-center gap-3 rounded-lg py-2 pr-3 pl-2 text-sm hover:bg-muted"
    >
      {showTeam && (
        <span className="w-24 shrink-0 truncate text-xs text-muted-foreground">
          {issue.teamTitle}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate font-medium">{issue.title}</span>
      {!statuses && (
        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
          {issue.statusTitle ?? t("No status")}
        </span>
      )}
      <Avatar size="sm" title={issue.assigneeName ?? t("Unassigned")}>
        <AvatarFallback className="text-[0.625rem]">
          {issue.assigneeName ? issue.assigneeName.slice(0, 2).toUpperCase() : "–"}
        </AvatarFallback>
      </Avatar>
    </Link>
  );

  const newIssueHref = (teamId: string, statusId?: string) =>
    `/${workspaceId}/${teamId}/new${statusId ? `?status=${statusId}` : ""}`;

  async function reorder(status: string, group: T[]) {
    setError(null);
    // The server keeps one order per team: put the reordered group back among the others.
    const next = [...groups].flatMap(([key, items]) => (key === status ? group : items));
    onChange!(next);
    const res = await fetch(`/api/workspace/${workspaceId}/team/${next[0]!.teamId}/issue/order`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: next.map((i) => i.id) }),
    });
    if (!res.ok) {
      setError(t("Could not save the new order."));
      onRevert?.();
    }
  }

  if (!statuses)
    return (
      <ul className="flex flex-col">
        {issues.map((issue) => (
          <li key={issue.id}>{row(issue)}</li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-4">
      {[...groups]
        .filter(([, items]) => items.length > 0)
        .map(([status, items]) => (
          <section key={status} className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm font-medium">
              {status || t("No status")}
              <span className="font-normal text-muted-foreground">{items.length}</span>
              <Link
                href={newIssueHref(items[0]!.teamId, statuses.find((s) => s.title === status)?.id)}
                aria-label={t("New issue")}
                className={buttonVariants({
                  variant: "ghost",
                  size: "icon-xs",
                  className: "ml-auto",
                })}
              >
                <PlusIcon />
              </Link>
            </h2>
            {onChange ? (
              <SortableList
                items={items}
                onReorder={(group) => reorder(status, group)}
                label={(issue) => issue.title}
                flat
              >
                {row}
              </SortableList>
            ) : (
              <ul className="flex flex-col">
                {items.map((issue) => (
                  <li key={issue.id}>{row(issue)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
