"use client";

import { use } from "react";
import Link from "next/link";
import { KanbanBoard } from "@/components/kanban-board";
import { PageStatus } from "@/components/page-status";
import { buttonVariants } from "@/components/ui/button";
import type { Status, TeamWithIssues } from "@/lib/api-types";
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
  const { data, error, notFound, mutate } = useApi<TeamWithIssues>(`/api/workspace/${workspaceId}/team/${teamId}`);
  const statuses = useApi<Status[]>(`/api/workspace/${workspaceId}/team/${teamId}/status`);

  if (notFound) return <PageStatus>{t("Team not found.")}</PageStatus>;
  if (error || statuses.error) return <PageStatus>{t("Could not load the team.")}</PageStatus>;
  if (!data || !statuses.data) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${data.workspaceId}`} className="text-sm text-muted-foreground underline">
          {t("Back to workspace")}
        </Link>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{t("{team} board", { team: data.title })}</h1>
          <div className="flex items-center gap-2">
            <Link
              href={`/${data.workspaceId}/${data.id}/settings`}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("Settings")}
            </Link>
            <Link href={`/${data.workspaceId}/${data.id}/new`} className={buttonVariants()}>
              {t("Create issue")}
            </Link>
          </div>
        </div>
      </div>
      <KanbanBoard
        workspaceId={data.workspaceId}
        teamId={data.id}
        statuses={statuses.data}
        issues={data.issues}
        onChange={(issues) => void mutate({ ...data, issues }, { revalidate: false })}
        onRevert={() => void mutate()}
      />
    </div>
  );
}
