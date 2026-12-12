"use client";

import { useState } from "react";
import Link from "next/link";
import { SortableList } from "@/components/sortable-list";
import type { IssueSummary } from "@/lib/api-types";

/**
 * Issues as reorderable rows linking to each issue. The order is shared by every list in the workspace.
 * `onChange(next)` applies the new order locally; `onRevert` reloads after a failed save.
 */
export function IssueList<T extends IssueSummary & { teamTitle?: string }>({
  workspaceId,
  issues,
  showTeam = false,
  onChange,
  onRevert,
}: {
  workspaceId: string;
  issues: T[];
  showTeam?: boolean;
  onChange: (next: T[]) => void;
  onRevert: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function reorder(next: T[]) {
    setError(null);
    onChange(next);
    const res = await fetch(`/api/workspace/${workspaceId}/issue/order`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: next.map((i) => i.id) }),
    });
    if (!res.ok) {
      setError("Could not save the new order.");
      onRevert();
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <SortableList items={issues} onReorder={reorder} label={(issue) => issue.title}>
        {(issue) => (
          <Link
            href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
            className="flex items-center justify-between gap-4 py-3 pr-4 pl-2 hover:bg-muted"
          >
            <span className="truncate">{issue.title}</span>
            <span className="flex shrink-0 gap-3 text-muted-foreground">
              {showTeam && <span>{issue.teamTitle}</span>}
              <span>{issue.statusTitle ?? "No status"}</span>
            </span>
          </Link>
        )}
      </SortableList>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
