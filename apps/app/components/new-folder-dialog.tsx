"use client";

import { PlusIcon } from "lucide-react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/** "New folder" button and modal; creates the folder in `parentId` (null = top level) and calls `onCreated`. */
export function NewFolderDialog({
  space,
  parentId,
  onCreated,
}: {
  space: string;
  parentId: string | null;
  onCreated: () => void;
}) {
  const send = useSend();
  const t = useT();

  const onSubmit = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      if (!title) {
        return t("Name is required");
      }
      const res = await send(
        api.drive({ space }).folder.post({ title, parentId })
      );
      if (!res?.response.ok) {
        return t("Could not create folder");
      }
      onCreated();
    },
    [onCreated, parentId, send, space, t]
  );

  return (
    <FormDialog
      onSubmit={onSubmit}
      pendingLabel={t("Creating…")}
      submitLabel={t("Create")}
      title={t("New folder")}
      trigger={
        <>
          <PlusIcon />
          {t("New folder")}
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Name")}
        <Input autoFocus name="title" required />
      </label>
    </FormDialog>
  );
}
