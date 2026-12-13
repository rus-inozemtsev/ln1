"use client";

import { SettingsIcon } from "lucide-react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import type { Workspace } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/**
 * "Settings" button and the workspace settings modal (for now only the title).
 * The modal has no URL of its own; on success it closes and calls `onSaved`.
 */
export function WorkspaceSettingsDialog({
  workspace,
  onSaved,
}: {
  workspace: Workspace;
  onSaved: () => void;
}) {
  const send = useSend();
  const t = useT();

  const onSubmit = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      if (!title) {
        return t("Title is required");
      }
      const res = await send("PATCH", `/api/workspace/${workspace.id}`, {
        title,
      });
      if (!res?.ok) {
        return res?.status === 404
          ? t("Workspace not found")
          : t("Could not save settings");
      }
      onSaved();
    },
    [onSaved, send, t, workspace.id]
  );

  return (
    <FormDialog
      onSubmit={onSubmit}
      pendingLabel={t("Saving…")}
      submitLabel={t("Save")}
      title={t("Workspace settings")}
      trigger={
        <>
          <SettingsIcon />
          {t("Settings")}
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <Input autoFocus defaultValue={workspace.title} name="title" required />
      </label>
    </FormDialog>
  );
}
