"use client";

import { use, useCallback } from "react";
import { IssueList } from "@/components/issue-list";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import type { ProjectWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A project: its lead, teams and issues. */
export function ProjectView({
  params,
}: {
  params: Promise<{ workspaceId: string; projectId: string }>;
}) {
  const { workspaceId, projectId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<ProjectWithIssues>(
    `/api/workspace/${workspaceId}/project/${projectId}`
  );
  const onSaved = useCallback(() => void mutate(), [mutate]);

  if (notFound) {
    return <PageStatus>{t("Project not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the project.")}</PageStatus>;
  }
  if (!data) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: t("Projects"), href: `/${workspaceId}/project` },
          { title: data.title },
        ]}
      >
        {/* Remounted after a save so the form starts from the saved project. */}
        <ProjectDialog
          key={JSON.stringify([data.title, data.leadId, data.teams])}
          onSaved={onSaved}
          project={data}
          workspaceId={workspaceId}
        />
      </PageHeader>
      <p className="text-muted-foreground px-2 text-sm">
        {t("Lead: {lead} · Teams: {teams}", {
          lead: data.leadName ?? t("No lead"),
          teams: data.teams.map((team) => team.title).join(", "),
        })}
      </p>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues in this project yet.")}</PageStatus>
      ) : (
        <IssueList issues={data.issues} showTeam workspaceId={workspaceId} />
      )}
    </div>
  );
}
