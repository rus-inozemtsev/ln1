"use client";

import { UsersIcon } from "lucide-react";
import { use } from "react";
import Link from "next/link";
import { CreateTeamDialog } from "@/components/create-team-dialog";
import { PageStatus } from "@/components/page-status";
import type { WorkspaceWithTeams } from "@/lib/api-types";
import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { WorkspaceSettingsDialog } from "@/components/workspace-settings-dialog";
import { PageHeader } from "@/components/page-header";

export function WorkspaceView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<WorkspaceWithTeams>(
    `/api/workspace/${workspaceId}`,
  );

  if (notFound) return <PageStatus>{t("Workspace not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the workspace.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }]}>
        <WorkspaceSettingsDialog workspace={data} onSaved={() => void mutate()} />
        <Link
          href={`/${data.id}/settings/membership`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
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
                href={`/${data.id}/${team.id}`}
                className="block truncate rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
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
