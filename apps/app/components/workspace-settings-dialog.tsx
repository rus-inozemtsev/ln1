"use client";

import { SettingsIcon } from "lucide-react";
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
import type { Workspace } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * "Settings" link and the workspace settings modal (for now only the title).
 * The modal has no URL of its own; on success it closes and calls `onSaved`.
 */
export function WorkspaceSettingsDialog({
  workspace,
  onSaved,
}: {
  workspace: Workspace;
  onSaved: () => void;
}) {
  const router = useRouter();
  const t = useT();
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
    const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
    if (!title) {
      setError(t("Title is required"));
      return;
    }
    setPending(true);
    setError(null);

    let res: Response;
    try {
      res = await fetch(`/api/workspace/${workspace.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
    } catch {
      setError(t("Could not save settings"));
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res.ok) {
      setError(res.status === 404 ? t("Workspace not found") : t("Could not save settings"));
      setPending(false);
      return;
    }
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        <SettingsIcon />
        {t("Settings")}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Workspace settings")}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Title")}
            <input
              name="title"
              required
              autoFocus
              defaultValue={workspace.title}
              className={inputClass}
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t("Cancel")}
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? t("Saving…") : t("Save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
