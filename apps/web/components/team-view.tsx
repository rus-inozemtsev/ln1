"use client";

import { use } from "react";
import Link from "next/link";
import { CreateIssueDialog } from "@/components/create-issue-dialog";
import { PageStatus } from "@/components/page-status";
import type { TeamWithIssues } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

export function TeamView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const { data, error, notFound } = useApi<TeamWithIssues>(`/api/workspaces/${workspaceId}/teams/${teamId}`);

  if (notFound) return <PageStatus>Team not found.</PageStatus>;
  if (error) return <PageStatus>Could not load the team.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${data.workspaceId}`} className="text-sm text-muted-foreground underline">
          Back to workspace
        </Link>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{data.title}</h1>
          <CreateIssueDialog workspaceId={data.workspaceId} teamId={data.id} />
        </div>
      </div>
      {data.issues.length === 0 ? (
        <PageStatus>No issues yet.</PageStatus>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.issues.map((issue) => (
            <li key={issue.id}>
              <Link
                href={`/${data.workspaceId}/${data.id}/${issue.id}`}
                className="block rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
              >
                {issue.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
