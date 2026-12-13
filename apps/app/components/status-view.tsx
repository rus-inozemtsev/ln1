"use client";

import type { ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { DeleteStatusDialog } from "@/components/delete-status-dialog";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { SortableList } from "@/components/sortable-list";
import { StatusDialog } from "@/components/status-dialog";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

function statusTitle(status: Status) {
  return status.title;
}

export function StatusView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`
  );
  const refresh = useCallback(() => void mutate(), [mutate]);
  const [orderError, setOrderError] = useState<string | null>(null);

  const reorder = useCallback(
    async (next: Status[]) => {
      setOrderError(null);
      void mutate(next, { revalidate: false });
      const res = await fetch(
        `/api/workspace/${workspaceId}/team/${teamId}/status/order`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: next.map((s) => s.id) }),
        }
      );
      if (!res.ok) {
        setOrderError(t("Could not save the new order."));
        void mutate();
      }
    },
    [mutate, t, teamId, workspaceId]
  );

  const header = (
    <PageHeader
      crumbs={[
        { title: t("Settings"), href: `/${workspaceId}/${teamId}/settings` },
        { title: t("Status") },
      ]}
    >
      {data ? (
        <StatusDialog
          onSaved={refresh}
          teamId={teamId}
          workspaceId={workspaceId}
        />
      ) : null}
    </PageHeader>
  );

  let body: ReactNode;
  if (notFound) {
    body = <PageStatus>{t("Team not found.")}</PageStatus>;
  } else if (error) {
    body = <PageStatus>{t("Could not load statuses.")}</PageStatus>;
  } else if (!data) {
    body = <PageStatus>{t("Loading…")}</PageStatus>;
  } else if (data.length === 0) {
    body = <PageStatus>{t("No statuses yet.")}</PageStatus>;
  } else {
    body = (
      <SortableList flat items={data} label={statusTitle} onReorder={reorder}>
        {(status) => (
          <div className="flex items-center justify-between gap-4 py-1 pr-3 pl-2">
            <span className="truncate">{status.title}</span>
            <div className="flex shrink-0 items-center gap-2">
              <StatusDialog
                onSaved={refresh}
                status={status}
                teamId={teamId}
                workspaceId={workspaceId}
              />
              <DeleteStatusDialog
                onDeleted={refresh}
                status={status}
                teamId={teamId}
                workspaceId={workspaceId}
              />
            </div>
          </div>
        )}
      </SortableList>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {header}
      {body}
      {orderError ? (
        <p className="text-destructive text-sm">{orderError}</p>
      ) : null}
    </div>
  );
}
