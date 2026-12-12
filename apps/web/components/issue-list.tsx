import Link from "next/link";
import type { IssueSummary } from "@/lib/api-types";

/** Issues as rows linking to each issue. */
export function IssueList({
  workspaceId,
  issues,
  showTeam = false,
}: {
  workspaceId: string;
  issues: (IssueSummary & { teamTitle?: string })[];
  showTeam?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {issues.map((issue) => (
        <li key={issue.id}>
          <Link
            href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
            className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
          >
            <span className="truncate">{issue.title}</span>
            <span className="flex shrink-0 gap-3 text-muted-foreground">
              {showTeam && <span>{issue.teamTitle}</span>}
              <span>{issue.statusTitle ?? "No status"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
