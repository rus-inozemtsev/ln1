"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { Status } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import type { StatusColor } from "@/lib/status-colors";
import { statusColors } from "@/lib/status-colors";
import { useSend } from "@/lib/use-send";

/**
 * "Create status" modal, or "Edit status" modal when `status` is given.
 * The modal has no URL of its own; on success it closes and calls `onSaved`.
 */
export function StatusDialog({
  organizationId,
  teamId,
  status,
  onSaved,
}: {
  organizationId: string;
  teamId: string;
  status?: Status;
  onSaved: () => void;
}) {
  const send = useSend();
  const t = useT();
  const isEdit = status !== undefined;

  const onSubmit = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      if (!title) {
        return t("Title is required");
      }
      const base = api.organization({ organizationId }).team({ teamId }).status;
      // The picker offers only `statusColors`; the API validates it again.
      const color = formValue(form, "color") as StatusColor;
      const body = { title, color };
      const res = await send(
        status ? base({ statusId: status.id }).patch(body) : base.post(body)
      );
      if (res?.status === 404) {
        return status ? t("Status not found") : t("Team not found");
      }
      if (!res?.response.ok) {
        return status
          ? t("Could not save status")
          : t("Could not create status");
      }
      onSaved();
    },
    [onSaved, send, status, t, teamId, organizationId]
  );

  return (
    <FormDialog
      onSubmit={onSubmit}
      pendingLabel={isEdit ? t("Saving…") : t("Creating…")}
      submitLabel={isEdit ? t("Save") : t("Create")}
      title={isEdit ? t("Edit status") : t("Create status")}
      trigger={
        <>
          {isEdit ? <PencilIcon /> : <PlusIcon />}
          {isEdit ? t("Edit") : t("New status")}
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <Input autoFocus defaultValue={status?.title} name="title" required />
      </label>
      <fieldset className="flex flex-col gap-1.5 text-sm">
        <legend className="mb-1.5">{t("Color")}</legend>
        <div className="grid grid-cols-8 gap-2">
          {statusColors.map((color) => (
            <label
              className={`aspect-square cursor-pointer rounded-full bg-${color} ring-offset-background has-checked:ring-ring has-focus-visible:outline-ring has-checked:ring-2 has-checked:ring-offset-2 has-focus-visible:outline-2`}
              key={color}
            >
              <input
                aria-label={color}
                className="sr-only"
                defaultChecked={color === (status?.color ?? "gray-500")}
                name="color"
                type="radio"
                value={color}
              />
            </label>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  );
}
