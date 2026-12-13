"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useCallback } from "react";
import { KanbanBoard } from "@/components/kanban-board";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { buttonVariants } from "@/components/ui/button";
import type { IssueSummary, Status, TeamWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** The team's issues as a kanban board, one column per status. */
export function BoardView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const { data, error, mutate } = useApi<TeamWithIssues>(
    `/api/workspace/${workspaceId}/team/${teamId}`
  );
  const statuses = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`
  );
  const onChange = useCallback(
    (issues: IssueSummary[]) => {
      if (data) {
        void mutate({ ...data, issues }, { revalidate: false });
      }
    },
    [data, mutate]
  );
  const onRevert = useCallback(() => void mutate(), [mutate]);

  if (error || statuses.error || !(data && statuses.data)) {
    return (
      <QueryStatus
        error={error ?? statuses.error}
        failed="Could not load the team."
        notFound="Team not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: data.title, href: `/${data.workspaceId}/${data.id}` },
          { title: t("Board") },
        ]}
      >
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.workspaceId}/${data.id}/new`}
        >
          <PlusIcon />
          {t("New issue")}
        </Link>
      </PageHeader>
      <KanbanBoard
        issues={data.issues}
        onChange={onChange}
        onRevert={onRevert}
        statuses={statuses.data}
        teamId={data.id}
        workspaceId={data.workspaceId}
      />
    </div>
  );
}
