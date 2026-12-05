"use client";

import { use } from "react";
import Link from "next/link";
import { DeleteStatusDialog } from "@/components/delete-status-dialog";
import { PageStatus } from "@/components/page-status";
import { StatusDialog } from "@/components/status-dialog";
import type { Status } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

export function StatusesView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const { data, error, notFound, mutate } = useApi<Status[]>(
    `/api/workspaces/${workspaceId}/teams/${teamId}/statuses`,
  );
  const refresh = () => void mutate();

  const header = (
    <div className="flex flex-col gap-2">
      <Link href={`/${workspaceId}/${teamId}/settings`} className="text-sm text-muted-foreground underline">
        Back to settings
      </Link>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Statuses</h1>
        {data && <StatusDialog workspaceId={workspaceId} teamId={teamId} onSaved={refresh} />}
      </div>
    </div>
  );

  let body;
  if (notFound) body = <PageStatus>Team not found.</PageStatus>;
  else if (error) body = <PageStatus>Could not load statuses.</PageStatus>;
  else if (!data) body = <PageStatus>Loading…</PageStatus>;
  else if (data.length === 0) body = <PageStatus>No statuses yet.</PageStatus>;
  else
    body = (
      <ul className="flex flex-col gap-2">
        {data.map((status) => (
          <li
            key={status.id}
            className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium"
          >
            <span className="truncate">{status.title}</span>
            <div className="flex shrink-0 items-center gap-2">
              <StatusDialog workspaceId={workspaceId} teamId={teamId} status={status} onSaved={refresh} />
              <DeleteStatusDialog workspaceId={workspaceId} teamId={teamId} status={status} onDeleted={refresh} />
            </div>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="flex flex-col gap-6">
      {header}
      {body}
    </div>
  );
}
