"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
  const failMessage = isEdit ? t("Could not save status") : t("Could not create status");

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setPending(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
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
      setError(
        res.status === 404 ? (isEdit ? t("Status not found") : t("Team not found")) : failMessage,
      );
      setPending(false);
      return;
    }
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        {isEdit ? <PencilIcon /> : <PlusIcon />}
        {isEdit ? t("Edit") : t("New status")}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? t("Edit status") : t("Create status")}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Title")}
            <input
              name="title"
              required
              autoFocus
              defaultValue={status?.title}
              className={inputClass}
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t("Cancel")}
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {isEdit
                ? pending
                  ? t("Saving…")
                  : t("Save")
                : pending
                  ? t("Creating…")
                  : t("Create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
