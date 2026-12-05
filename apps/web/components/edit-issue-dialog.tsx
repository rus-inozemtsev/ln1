"use client";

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
import type { Issue, Status } from "@/lib/api-types";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const textareaClass =
  "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "Edit" button and "Edit issue" modal (title, description, status). On success it closes and calls `onSaved`. */
export function EditIssueDialog({
  workspaceId,
  teamId,
  issue,
  statuses,
  onSaved,
}: {
  workspaceId: string;
  teamId: string;
  issue: Issue;
  statuses: Status[];
  onSaved: () => void;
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

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "");
    const statusId = String(formData.get("statusId") ?? "") || null;
    if (!title) {
      setError("Title is required");
      return;
    }
    setPending(true);
    setError(null);

    let res: Response;
    try {
      res = await fetch(`/api/workspaces/${workspaceId}/teams/${teamId}/issues/${issue.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, statusId }),
      });
    } catch {
      setError("Could not save issue");
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res.ok) {
      setError(
        res.status === 404 ? "Issue not found" : res.status === 422 ? "Unknown status" : "Could not save issue",
      );
      setPending(false);
      return;
    }
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>Edit</DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Edit issue</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            Title
            <input name="title" required autoFocus defaultValue={issue.title} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Status
            <select name="statusId" defaultValue={issue.statusId ?? ""} className={inputClass}>
              <option value="">No status</option>
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Description (optional)
            <textarea
              name="description"
              rows={5}
              defaultValue={issue.description ?? ""}
              className={textareaClass}
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
