"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

/** "Delete" button and confirmation modal for a status. On success it closes and calls `onDeleted`. */
export function DeleteStatusDialog({
  workspaceId,
  teamId,
  status,
  onDeleted,
}: {
  workspaceId: string;
  teamId: string;
  status: Status;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) {
      setError(null);
      setPending(false);
    }
  }, []);

  const onConfirm = useCallback(async () => {
    setPending(true);
    setError(null);

    let res: Response;
    try {
      res = await fetch(
        `/api/workspace/${workspaceId}/team/${teamId}/status/${status.id}`,
        {
          method: "DELETE",
        }
      );
    } catch {
      setError(t("Could not delete status"));
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    // 404 means it is already gone: treat as done.
    if (!res.ok && res.status !== 404) {
      setError(t("Could not delete status"));
      setPending(false);
      return;
    }
    onOpenChange(false);
    onDeleted();
  }, [onDeleted, onOpenChange, router, status.id, t, teamId, workspaceId]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger
        render={
          <Button
            className="text-destructive hover:text-destructive"
            size="sm"
            variant="ghost"
          />
        }
      >
        <Trash2Icon />
        {t("Delete")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Delete status")}</DialogTitle>
          <DialogDescription>
            {t(
              "Delete “{title}”? Issues with this status will be left without a status.",
              {
                title: status.title,
              }
            )}
          </DialogDescription>
        </DialogHeader>
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {t("Cancel")}
          </DialogClose>
          <Button disabled={pending} onClick={onConfirm} variant="destructive">
            {pending ? t("Deleting…") : t("Delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
