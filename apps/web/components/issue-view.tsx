"use client";

import { use } from "react";
import Link from "next/link";
import { EditIssueDialog } from "@/components/edit-issue-dialog";
import { IssueComments } from "@/components/issue-comments";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PageStatus } from "@/components/page-status";
import type { Issue, Status } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

export function IssueView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string; issueId: string }>;
}) {
  const { workspaceId, teamId, issueId } = use(params);
  const issueUrl = `/api/workspace/${workspaceId}/team/${teamId}/issue/${issueId}`;
  const { data, error, notFound, mutate } = useApi<Issue>(issueUrl);
  const { data: statuses } = useApi<Status[]>(`/api/workspace/${workspaceId}/team/${teamId}/status`);

  if (notFound) return <PageStatus>Issue not found.</PageStatus>;
  if (error) return <PageStatus>Could not load the issue.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;

  const statusTitle = data.statusId ? statuses?.find((s) => s.id === data.statusId)?.title : null;

  return (
    <div className="flex flex-col gap-2">
      <Link href={`/${workspaceId}/${teamId}`} className="text-sm text-muted-foreground underline">
        Back to team
      </Link>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{data.title}</h1>
        {statuses && (
          <EditIssueDialog
            workspaceId={workspaceId}
            teamId={teamId}
            issue={data}
            statuses={statuses}
            onSaved={() => void mutate()}
          />
        )}
      </div>
      {statuses && <p className="text-sm text-muted-foreground">Status: {statusTitle ?? "No status"}</p>}
      {data.description ? (
        <MarkdownEditor key={data.description} markdown={data.description} editable={false} />
      ) : (
        <PageStatus>No description.</PageStatus>
      )}
      <div className="mt-6">
        <IssueComments url={`${issueUrl}/comment`} />
      </div>
    </div>
  );
}
