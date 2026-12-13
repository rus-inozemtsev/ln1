"use client";

import { use } from "react";
import Link from "next/link";
import { IssueList } from "@/components/issue-list";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 border-b pb-3">
        <Breadcrumb>
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={`/${workspaceId}/project`} />}>{t("Projects")}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{data.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {/* Remounted after a save so the form starts from the saved project. */}
        <ProjectDialog
          key={JSON.stringify([data.title, data.leadId, data.teams])}
          workspaceId={workspaceId}
          project={data}
          onSaved={() => void mutate()}
        />
      </div>
      <p className="px-2 text-sm text-muted-foreground">
        {t("Lead: {lead} · Teams: {teams}", {
          lead: data.leadName ?? t("No lead"),
          teams: data.teams.map((team) => team.title).join(", "),
        })}
      </p>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues in this project yet.")}</PageStatus>
      ) : (
        <IssueList workspaceId={workspaceId} issues={data.issues} showTeam />
      )}
    </div>
  );
}
