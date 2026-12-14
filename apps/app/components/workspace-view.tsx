"use client";

import Link from "next/link";
import { use } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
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
  const { data, error } = useApi<WorkspaceWithTeams>(
    `/api/workspace/${workspaceId}`
  );

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the workspace."
        notFound="Workspace not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }]} />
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
