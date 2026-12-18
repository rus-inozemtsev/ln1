"use client";

import { use, useCallback } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { ProjectDialog } from "@/components/project-dialog";
import { QueryStatus } from "@/components/query-status";
import { TaskList } from "@/components/task-list";
import type { ProjectWithTasks } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A project: its lead, teams and tasks. */
export function ProjectView({
  params,
}: {
  params: Promise<{ organizationId: string; projectId: string }>;
}) {
  const { organizationId, projectId } = use(params);
  const t = useT();
  const { data, error, mutate } = useApi<ProjectWithTasks>(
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
      {data.tasks.length === 0 ? (
        <PageStatus>{t("No tasks in this project yet.")}</PageStatus>
      ) : (
        <TaskList organizationId={organizationId} showTeam tasks={data.tasks} />
      )}
    </div>
  );
}
