"use client";

import { use, useCallback } from "react";
import { IssueList } from "@/components/issue-list";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import { QueryStatus } from "@/components/query-status";
import type { ProjectWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A project: its lead, teams and issues. */
export function ProjectView({
  params,
}: {
  params: Promise<{ organizationId: string; projectId: string }>;
}) {
  const { organizationId, projectId } = use(params);
  const t = useT();
  const { data, error, mutate } = useApi<ProjectWithIssues>(
    `/api/organization/${organizationId}/project/${projectId}`
  );
  const onSaved = useCallback(() => void mutate(), [mutate]);

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the project."
        notFound="Project not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: t("Projects"), href: `/${organizationId}/project` },
          { title: data.title },
        ]}
      >
        {/* Remounted after a save so the form starts from the saved project. */}
        <ProjectDialog
          key={JSON.stringify([data.title, data.leadId, data.teams])}
          onSaved={onSaved}
          organizationId={organizationId}
          project={data}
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
        <IssueList
          issues={data.issues}
          organizationId={organizationId}
          showTeam
        />
      )}
    </div>
  );
}
