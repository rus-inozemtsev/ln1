"use client";

import { use } from "react";
import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import type { WorkspaceIssue } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

/** Every issue in the workspace, each with its team. */
export function AllIssuesView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const { data, error, notFound } = useApi<WorkspaceIssue[]>(`/api/workspace/${workspaceId}/issue`);

  let body;
  if (notFound) body = <PageStatus>Workspace not found.</PageStatus>;
  else if (error) body = <PageStatus>Could not load issues.</PageStatus>;
  else if (!data) body = <PageStatus>Loading…</PageStatus>;
  else if (data.length === 0) body = <PageStatus>No issues yet.</PageStatus>;
  else
    body = (
      <ul className="flex flex-col gap-2">
        {data.map((issue) => (
          <li key={issue.id}>
            <Link
              href={`/${workspaceId}/${issue.teamId}/${issue.id}`}
              className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              <span className="truncate">{issue.title}</span>
              <span className="flex shrink-0 gap-3 text-muted-foreground">
                <span>{issue.teamTitle}</span>
                <span>{issue.statusTitle ?? "No status"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">All issues</h1>
      {body}
    </div>
  );
}
