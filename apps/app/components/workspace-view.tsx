"use client";

import { UsersIcon } from "lucide-react";
import Link from "next/link";
import { use, useCallback } from "react";
import { CreateTeamDialog } from "@/components/create-team-dialog";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { buttonVariants } from "@/components/ui/button";
import { WorkspaceSettingsDialog } from "@/components/workspace-settings-dialog";
import type { WorkspaceWithTeams } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function WorkspaceView({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<WorkspaceWithTeams>(
    `/api/workspace/${workspaceId}`
  );

  const onSaved = useCallback(() => void mutate(), [mutate]);

  if (notFound) {
    return <PageStatus>{t("Workspace not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the workspace.")}</PageStatus>;
  }
  if (!data) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }]}>
        <WorkspaceSettingsDialog onSaved={onSaved} workspace={data} />
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.id}/settings/membership`}
        >
          <UsersIcon />
          {t("Members")}
        </Link>
        <CreateTeamDialog workspaceId={data.id} />
      </PageHeader>
      {data.teams.length === 0 ? (
        <PageStatus>{t("No teams yet.")}</PageStatus>
      ) : (
        <ul className="flex flex-col">
          {data.teams.map((team) => (
            <li key={team.id}>
              <Link
                className="hover:bg-muted block truncate rounded-lg px-3 py-2 text-sm font-medium"
                href={`/${data.id}/${team.id}`}
              >
                {team.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
