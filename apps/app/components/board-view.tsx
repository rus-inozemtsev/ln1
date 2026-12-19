"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { KanbanBoard } from "@/components/kanban-board";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useTeamTasks } from "@/lib/use-team-tasks";

/** The team's tasks as a kanban board, one column per status. */
export function BoardView({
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
      <PageHeader
        crumbs={[
          { title: data.title, href: `/${data.organizationId}/${data.id}` },
          { title: t("Board") },
        ]}
      >
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.organizationId}/${data.id}/new`}
        >
          <PlusIcon />
          {t("New task")}
        </Link>
      </PageHeader>
      <KanbanBoard
        onChange={onChange}
        onRevert={onRevert}
        organizationId={data.organizationId}
        statuses={data.statuses}
        tasks={data.tasks}
        teamId={data.id}
      />
    </div>
  );
}
