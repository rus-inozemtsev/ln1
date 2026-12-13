"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * "Create status" modal, or "Edit status" modal when `status` is given.
 * The modal has no URL of its own; on success it closes and calls `onSaved`.
 */
export function StatusDialog({
  workspaceId,
  teamId,
  status,
  onSaved,
}: {
  workspaceId: string;
  teamId: string;
  status?: Status;
  onSaved: () => void;
}) {
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isEdit = status !== undefined;
  const failMessage = isEdit
    ? t("Could not save status")
    : t("Could not create status");

  let submitLabel: string;
  if (isEdit) {
    submitLabel = pending ? t("Saving…") : t("Save");
  } else {
    submitLabel = pending ? t("Creating…") : t("Create");
  }

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) {
      setError(null);
      setPending(false);
    }
  }, []);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const title = String(
        new FormData(e.currentTarget).get("title") ?? ""
      ).trim();
      if (!title) {
        setError(t("Title is required"));
        return;
      }
      setPending(true);
      setError(null);

      const base = `/api/workspace/${workspaceId}/team/${teamId}/status`;
      let res: Response;
      try {
        res = await fetch(isEdit ? `${base}/${status.id}` : base, {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title }),
        });
      } catch {
        setError(failMessage);
        setPending(false);
        return;
      }

      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res.ok) {
        const notFoundMessage = isEdit
          ? t("Status not found")
          : t("Team not found");
        setError(res.status === 404 ? notFoundMessage : failMessage);
        setPending(false);
        return;
      }
      onOpenChange(false);
      onSaved();
    },
    [
      failMessage,
      isEdit,
      onOpenChange,
      onSaved,
      router,
      status,
      t,
      teamId,
      workspaceId,
    ]
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger render={<Button size="sm" variant="ghost" />}>
        {isEdit ? <PencilIcon /> : <PlusIcon />}
        {isEdit ? t("Edit") : t("New status")}
      </DialogTrigger>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? t("Edit status") : t("Create status")}
            </DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Title")}
            <input
              autoFocus
              className={inputClass}
              defaultValue={status?.title}
              name="title"
              required
            />
          </label>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button disabled={pending} type="submit">
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
