"use client";

import { use } from "react";
import Link from "next/link";
import { IssueList } from "@/components/issue-list";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import type { ProjectWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A project: its lead, teams and issues. */
export function ProjectView({ params }: { params: Promise<{ workspaceId: string; projectId: string }> }) {
  const { workspaceId, projectId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<ProjectWithIssues>(
    `/api/workspace/${workspaceId}/project/${projectId}`,
  );

  if (notFound) return <PageStatus>{t("Project not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the project.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${workspaceId}/project`} className="text-sm text-muted-foreground underline">
          {t("Back to projects")}
        </Link>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{data.title}</h1>
          {/* Remounted after a save so the form starts from the saved project. */}
          <ProjectDialog
            key={JSON.stringify([data.title, data.leadId, data.teams])}
            workspaceId={workspaceId}
            project={data}
            onSaved={() => void mutate()}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {t("Lead: {lead} · Teams: {teams}", {
            lead: data.leadName ?? t("No lead"),
            teams: data.teams.map((team) => team.title).join(", "),
          })}
        </p>
      </div>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues in this project yet.")}</PageStatus>
      ) : (
        <IssueList workspaceId={workspaceId} issues={data.issues} showTeam />
      )}
    </div>
  );
}
