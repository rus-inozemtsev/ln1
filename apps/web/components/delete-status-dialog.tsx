"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setPending(false);
    }
  }

  async function onConfirm() {
    setPending(true);
    setError(null);

    let res: Response;
    try {
      res = await fetch(`/api/workspaces/${workspaceId}/teams/${teamId}/statuses/${status.id}`, {
        method: "DELETE",
      });
    } catch {
      setError("Could not delete status");
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    // 404 means it is already gone: treat as done.
    if (!res.ok && res.status !== 404) {
      setError("Could not delete status");
      setPending(false);
      return;
    }
    onOpenChange(false);
    onDeleted();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>Delete</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete status</DialogTitle>
          <DialogDescription>
            Delete “{status.title}”? Issues with this status will be left without a status.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
