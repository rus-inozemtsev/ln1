"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { SortableList } from "@/components/sortable-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import type { IssueSummary, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

type Row = IssueSummary & { teamTitle?: string };

function issueTitle(issue: Row) {
  return issue.title;
}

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
  if (statuses) {
    for (const issue of issues) {
      const key = issue.statusTitle ?? "";
      groups.set(key, [...(groups.get(key) ?? []), issue]);
    }
  }

  const row = (issue: Row) => (
    <Link
      className="hover:bg-muted flex min-w-0 items-center gap-3 rounded-lg py-2 pr-3 pl-2 text-sm"
      href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
    >
      {showTeam ? (
        <span className="text-muted-foreground w-24 shrink-0 truncate text-xs">
          {issue.teamTitle}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate font-medium">{issue.title}</span>
      {statuses ? null : (
        <span className="text-muted-foreground hidden shrink-0 text-xs sm:inline">
          {issue.statusTitle ?? t("No status")}
        </span>
      )}
      <Avatar size="sm" title={issue.assigneeName ?? t("Unassigned")}>
        <AvatarFallback className="text-[0.625rem]">
          {issue.assigneeName
            ? issue.assigneeName.slice(0, 2).toUpperCase()
            : "–"}
        </AvatarFallback>
      </Avatar>
    </Link>
  );

  const newIssueHref = (teamId: string, statusId?: string) =>
    `/${workspaceId}/${teamId}/new${statusId ? `?status=${statusId}` : ""}`;

  // Rows are grouped by status title, so the group's own issues tell which group it is.
  const reorder = useCallback(
    async (group: T[]) => {
      const [first] = group;
      if (!first) {
        return;
      }
      const status = first.statusTitle ?? "";
      setError(null);
      // The server keeps one order per team: put the reordered group back among the others.
      const next = [...groups].flatMap(([key, items]) =>
        key === status ? group : items
      );
      onChange?.(next);
      const res = await fetch(
        `/api/workspace/${workspaceId}/team/${first.teamId}/issue/order`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: next.map((i) => i.id) }),
        }
      );
      if (!res.ok) {
        setError(t("Could not save the new order."));
        onRevert?.();
      }
    },
    [groups, onChange, onRevert, t, workspaceId]
  );

  if (!statuses) {
    return (
      <ul className="flex flex-col">
        {issues.map((issue) => (
          <li key={issue.id}>{row(issue)}</li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {[...groups].map(([status, items]) => {
        const [first] = items;
        if (!first) {
          return null;
        }
        return (
          <section className="flex flex-col gap-1" key={status}>
            <h2 className="bg-muted flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium">
              {status || t("No status")}
              <span className="text-muted-foreground font-normal">
                {items.length}
              </span>
              <Link
                aria-label={t("New issue")}
                className={buttonVariants({
                  variant: "ghost",
                  size: "icon-xs",
                  className: "ml-auto",
                })}
                href={newIssueHref(
                  first.teamId,
                  statuses.find((s) => s.title === status)?.id
                )}
              >
                <PlusIcon />
              </Link>
            </h2>
            {onChange ? (
              <SortableList
                flat
                items={items}
                label={issueTitle}
                onReorder={reorder}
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
        );
      })}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
