"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/** "⋯" menu of a folder or document with Rename and Delete, each confirmed in a modal. */
export function DriveItemMenu({
  space,
  kind,
  item,
  onRenamed,
  onDeleted,
}: {
  space: string;
  kind: "folder" | "document";
  item: { id: string; title: string };
  onRenamed: () => void;
  onDeleted: () => void;
}) {
  const send = useSend();
  const t = useT();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);

  const onOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDialog(null);
    }
  }, []);
  const openRename = useCallback(() => setDialog("rename"), []);
  const openDelete = useCallback(() => setDialog("delete"), []);

  const onRename = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      if (!title) {
        return t("Name is required");
      }
      if (title === item.title) {
        return;
      }
      const res = await send(
        kind === "folder"
          ? api.drive({ space }).folder({ folderId: item.id }).patch({ title })
          : api
              .drive({ space })
              .document({ documentId: item.id })
              .patch({ title })
      );
      if (!res?.response.ok) {
        return t("Could not rename");
      }
      onRenamed();
    },
    [item.id, item.title, kind, onRenamed, send, space, t]
  );

  const onDelete = useCallback(async () => {
    const res = await send(
      kind === "folder"
        ? api.drive({ space }).folder({ folderId: item.id }).delete()
        : api.drive({ space }).document({ documentId: item.id }).delete()
    );
    if (!res?.response.ok) {
      return t("Could not delete");
    }
    onDeleted();
  }, [item.id, kind, onDeleted, send, space, t]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={t("Actions for {title}", { title: item.title })}
              size="icon-sm"
              variant="ghost"
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={openRename}>
            {t("Rename")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openDelete} variant="destructive">
            {t("Delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormDialog
        onOpenChange={onOpenChange}
        onSubmit={onRename}
        open={dialog === "rename"}
        pendingLabel={t("Saving…")}
        submitLabel={t("Save")}
        title={t("Rename")}
      >
        <label className="flex flex-col gap-1.5 text-sm">
          {t("Name")}
          <Input autoFocus defaultValue={item.title} name="title" required />
        </label>
      </FormDialog>
      <FormDialog
        description={
          kind === "folder"
            ? t(
                "Delete “{title}”? Everything inside it is deleted too. This cannot be undone.",
                { title: item.title }
              )
            : t("Delete “{title}”? This cannot be undone.", {
                title: item.title,
              })
        }
        destructive
        onOpenChange={onOpenChange}
        onSubmit={onDelete}
        open={dialog === "delete"}
        pendingLabel={t("Deleting…")}
        submitLabel={t("Delete")}
        title={kind === "folder" ? t("Delete folder") : t("Delete document")}
      />
    </>
  );
}
