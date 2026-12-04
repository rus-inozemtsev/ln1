"use client";

import { use } from "react";
import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import type { Issue } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

export function IssueView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string; issueId: string }>;
}) {
  const { workspaceId, teamId, issueId } = use(params);
  const { data, error, notFound } = useApi<Issue>(
    `/api/workspaces/${workspaceId}/teams/${teamId}/issues/${issueId}`,
  );

  if (notFound) return <PageStatus>Issue not found.</PageStatus>;
  if (error) return <PageStatus>Could not load the issue.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;

  return (
    <div className="flex flex-col gap-2">
      <Link href={`/${workspaceId}/${teamId}`} className="text-sm text-muted-foreground underline">
        Back to team
      </Link>
      <h1 className="text-2xl font-semibold">{data.title}</h1>
      {data.description ? (
        <p className="whitespace-pre-wrap text-sm">{data.description}</p>
      ) : (
        <PageStatus>No description.</PageStatus>
      )}
    </div>
  );
}
