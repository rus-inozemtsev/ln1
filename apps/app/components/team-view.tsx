"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { TaskList } from "@/components/task-list";
import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useTeamTasks } from "@/lib/use-team-tasks";

export function TeamView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const t = useT();
  const { data, error, onChange, onRevert } = useTeamTasks(
    organizationId,
    teamId
  );

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the team."
        notFound="Team not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }, { title: t("Tasks") }]}>
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.organizationId}/${data.id}/new`}
        >
          <PlusIcon />
          {t("New task")}
        </Link>
      </PageHeader>
      {data.tasks.length === 0 ? (
        <PageStatus>{t("No tasks yet.")}</PageStatus>
      ) : (
        <TaskList
          onChange={onChange}
          onRevert={onRevert}
          organizationId={data.organizationId}
          statuses={data.statuses}
          tasks={data.tasks}
        />
      )}
    </div>
  );
}
