"use client";

import type { ReactNode } from "react";
import { use } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { TaskList } from "@/components/task-list";
import type { OrganizationTask } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Every task in the organization, each with its team. */
export function AllTasksView({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = use(params);
  const t = useT();
  const { data, error } = useApi<OrganizationTask[]>(
    `/api/organization/${organizationId}/task`
  );

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load tasks."
        notFound="Organization not found."
      />
    );
  } else if (data.length === 0) {
    body = <PageStatus>{t("No tasks yet.")}</PageStatus>;
  } else {
    body = <TaskList organizationId={organizationId} showTeam tasks={data} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Tasks") }]} />
      {body}
    </div>
  );
}
