"use client";

import { useState } from "react";
import Link from "next/link";
import { SortableList } from "@/components/sortable-list";
import type { IssueSummary } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Row = IssueSummary & { teamTitle?: string };

/**
 * Issues as rows linking to each issue. With `onChange` (one team's issues only, since the order is
 * per team) rows are reorderable: `onChange(next)` applies the new order locally, `onRevert` reloads
 * after a failed save.
 */
export function IssueList<T extends Row>({
  workspaceId,
  issues,
  showTeam = false,
  onChange,
  onRevert,
}: {
  workspaceId: string;
  issues: T[];
  showTeam?: boolean;
  onChange?: (next: T[]) => void;
  onRevert?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const t = useT();

  const row = (issue: Row, sortable: boolean) => (
    <Link
      href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
      className={cn(
        "flex min-w-0 flex-col gap-1 py-3 pr-4 text-sm font-medium hover:bg-muted",
        sortable ? "pl-2" : "rounded-lg border pl-4",
      )}
    >
      <span className="truncate">{issue.title}</span>
      <span className="flex flex-wrap gap-x-3 text-xs font-normal text-muted-foreground">
        {showTeam && <span>{issue.teamTitle}</span>}
        <span>{issue.assigneeName ?? t("Unassigned")}</span>
        <span>{issue.statusTitle ?? t("No status")}</span>
      </span>
    </Link>
  );

  if (!onChange)
    return (
      <ul className="flex flex-col gap-2">
        {issues.map((issue) => (
          <li key={issue.id}>{row(issue, false)}</li>
        ))}
      </ul>
    );

  async function reorder(next: T[]) {
    setError(null);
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

  return (
    <div className="flex flex-col gap-2">
      <SortableList items={issues} onReorder={reorder} label={(issue) => issue.title}>
        {(issue) => row(issue, true)}
      </SortableList>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
