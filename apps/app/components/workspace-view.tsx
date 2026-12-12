"use client";

import { use } from "react";
import Link from "next/link";
import { CreateTeamDialog } from "@/components/create-team-dialog";
import { PageStatus } from "@/components/page-status";
import type { WorkspaceWithTeams } from "@/lib/api-types";
import { buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { WorkspaceSettingsDialog } from "@/components/workspace-settings-dialog";

export function WorkspaceView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<WorkspaceWithTeams>(`/api/workspace/${workspaceId}`);

  if (notFound) return <PageStatus>{t("Workspace not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the workspace.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{data.title}</h1>
        <div className="flex items-center gap-2">
          <WorkspaceSettingsDialog workspace={data} onSaved={() => void mutate()} />
          <Link href={`/${data.id}/settings/membership`} className={buttonVariants({ variant: "link" })}>
            {t("Members")}
          </Link>
          <CreateTeamDialog workspaceId={data.id} />
        </div>
      </div>
      {data.teams.length === 0 ? (
        <PageStatus>{t("No teams yet.")}</PageStatus>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.teams.map((team) => (
            <li key={team.id}>
              <Link
                href={`/${data.id}/${team.id}`}
                className="block rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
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
