"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useCallback } from "react";
import { KanbanBoard } from "@/components/kanban-board";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { buttonVariants } from "@/components/ui/button";
import type { IssueSummary, TeamWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** The team's issues as a kanban board, one column per status. */
export function BoardView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const t = useT();
  const { data, error, mutate } = useApi<TeamWithIssues>(
    `/api/organization/${organizationId}/team/${teamId}`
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
          {t("New issue")}
        </Link>
      </PageHeader>
      <KanbanBoard
        issues={data.issues}
        onChange={onChange}
        onRevert={onRevert}
        organizationId={data.organizationId}
        statuses={data.statuses}
        teamId={data.id}
      />
    </div>
  );
}
