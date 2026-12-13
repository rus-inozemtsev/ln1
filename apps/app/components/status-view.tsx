"use client";

import { use, useState } from "react";
import { DeleteStatusDialog } from "@/components/delete-status-dialog";
import { PageStatus } from "@/components/page-status";
import { SortableList } from "@/components/sortable-list";
import { StatusDialog } from "@/components/status-dialog";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { PageHeader } from "@/components/page-header";

export function StatusView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`,
  );
  const refresh = () => void mutate();
  const [orderError, setOrderError] = useState<string | null>(null);

  async function reorder(next: Status[]) {
    setOrderError(null);
    void mutate(next, { revalidate: false });
    const res = await fetch(`/api/workspace/${workspaceId}/team/${teamId}/status/order`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: next.map((s) => s.id) }),
    });
    if (!res.ok) {
      setOrderError(t("Could not save the new order."));
      void mutate();
    }
  }

  const header = (
    <PageHeader
      crumbs={[
        { title: t("Settings"), href: `/${workspaceId}/${teamId}/settings` },
        { title: t("Status") },
      ]}
    >
      {data && <StatusDialog workspaceId={workspaceId} teamId={teamId} onSaved={refresh} />}
    </PageHeader>
  );

  let body;
  if (notFound) body = <PageStatus>{t("Team not found.")}</PageStatus>;
  else if (error) body = <PageStatus>{t("Could not load statuses.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else if (data.length === 0) body = <PageStatus>{t("No statuses yet.")}</PageStatus>;
  else
    body = (
      <SortableList items={data} onReorder={reorder} label={(status) => status.title} flat>
        {(status) => (
          <div className="flex items-center justify-between gap-4 py-1 pr-3 pl-2">
            <span className="truncate">{status.title}</span>
            <div className="flex shrink-0 items-center gap-2">
              <StatusDialog
                workspaceId={workspaceId}
                teamId={teamId}
                status={status}
                onSaved={refresh}
              />
              <DeleteStatusDialog
                workspaceId={workspaceId}
                teamId={teamId}
                status={status}
                onDeleted={refresh}
              />
            </div>
          </div>
        )}
      </SortableList>
    );

  return (
    <div className="flex flex-col gap-6">
      {header}
      {body}
      {orderError && <p className="text-sm text-destructive">{orderError}</p>}
    </div>
  );
}
