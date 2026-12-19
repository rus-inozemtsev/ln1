"use client";

import { Trash2Icon } from "lucide-react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { api } from "@/lib/api";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/** "Delete" button and confirmation modal for a status. On success it closes and calls `onDeleted`. */
export function DeleteStatusDialog({
  organizationId,
  teamId,
  status,
  onDeleted,
}: {
  organizationId: string;
  teamId: string;
  status: Status;
  onDeleted: () => void;
}) {
  const send = useSend();
  const t = useT();

  const onSubmit = useCallback(async () => {
    const res = await send(
      api
        .organization({ organizationId })
        .team({ teamId })
        .status({ statusId: status.id })
        .delete()
    );
    // 404 means it is already gone: treat as done.
    if (!res || (!res.response.ok && res.status !== 404)) {
      return t("Could not delete status");
    }
    onDeleted();
  }, [onDeleted, send, status.id, t, teamId, organizationId]);

  return (
    <FormDialog
      description={t(
        "Delete “{title}”? Tasks with this status will be left without a status.",
        { title: status.title }
      )}
      destructive
      onSubmit={onSubmit}
      pendingLabel={t("Deleting…")}
      submitLabel={t("Delete")}
      title={t("Delete status")}
      trigger={
        <>
          <Trash2Icon />
          {t("Delete")}
        </>
      }
    />
  );
}
