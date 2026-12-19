"use client";

import type { ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { DeleteStatusDialog } from "@/components/delete-status-dialog";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { SortableList } from "@/components/sortable-list";
import { StatusDialog } from "@/components/status-dialog";
import { api } from "@/lib/api";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

function statusTitle(status: Status) {
  return status.title;
}

export function StatusView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const t = useT();
  const send = useSend();
  const { data, error, mutate } = useApi(
    api.organization({ organizationId }).team({ teamId }).status
  );
  const refresh = useCallback(() => void mutate(), [mutate]);
  const [orderError, setOrderError] = useState<string | null>(null);

  const reorder = useCallback(
    async (next: Status[]) => {
      setOrderError(null);
      void mutate(next, { revalidate: false });
      const res = await send(
        api
          .organization({ organizationId })
          .team({ teamId })
          .status.order.put({ ids: next.map((s) => s.id) })
      );
      if (!res?.response.ok) {
        setOrderError(t("Could not save the new order."));
        void mutate();
      }
    },
    [mutate, send, t, teamId, organizationId]
  );

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load statuses."
        notFound="Team not found."
      />
    );
  } else if (data.length === 0) {
    body = <PageStatus>{t("No statuses yet.")}</PageStatus>;
  } else {
    body = (
      <SortableList flat items={data} label={statusTitle} onReorder={reorder}>
        {(status) => (
          <div className="flex items-center justify-between gap-4 py-1 pr-3 pl-2">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={`size-3 shrink-0 rounded-full bg-${status.color}`}
              />
              <span className="truncate">{status.title}</span>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <StatusDialog
                onSaved={refresh}
                organizationId={organizationId}
                status={status}
                teamId={teamId}
              />
              <DeleteStatusDialog
                onDeleted={refresh}
                organizationId={organizationId}
                status={status}
                teamId={teamId}
              />
            </div>
          </div>
        )}
      </SortableList>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {data ? (
        <div className="flex justify-end">
          <StatusDialog
            onSaved={refresh}
            organizationId={organizationId}
            teamId={teamId}
          />
        </div>
      ) : null}
      {body}
      {orderError ? (
        <p className="text-destructive text-sm">{orderError}</p>
      ) : null}
    </div>
  );
}
