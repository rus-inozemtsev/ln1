"use client";

import { use } from "react";
import { IssueList } from "@/components/issue-list";
import { PageStatus } from "@/components/page-status";
import type { WorkspaceIssue } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Every issue in the workspace, each with its team. */
export function AllIssuesView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const t = useT();
  const { data, error, notFound } = useApi<WorkspaceIssue[]>(`/api/workspace/${workspaceId}/issue`);

  let body;
  if (notFound) body = <PageStatus>{t("Workspace not found.")}</PageStatus>;
  else if (error) body = <PageStatus>{t("Could not load issues.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else if (data.length === 0) body = <PageStatus>{t("No issues yet.")}</PageStatus>;
  else
    body = (
      <IssueList workspaceId={workspaceId} issues={data} showTeam />
    );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("All issues")}</h1>
      {body}
    </div>
  );
}
