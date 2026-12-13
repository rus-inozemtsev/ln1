"use client";

import { PlusIcon } from "lucide-react";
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
import type { Team } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "Create team" button and modal. The modal has no URL of its own; on success it navigates to the new team. */
export function CreateTeamDialog({ workspaceId }: { workspaceId: string }) {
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

      let res: Response;
      try {
        res = await fetch(`/api/workspace/${workspaceId}/team`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title }),
        });
      } catch {
        setError(t("Could not create team"));
        setPending(false);
        return;
      }

      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res.ok) {
        setError(
          res.status === 404
            ? t("Workspace not found")
            : t("Could not create team")
        );
        setPending(false);
        return;
      }
      const team: Team = await res.json();
      onOpenChange(false);
      router.push(`/${workspaceId}/${team.id}`);
    },
    [onOpenChange, router, t, workspaceId]
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger render={<Button size="sm" variant="ghost" />}>
        <PlusIcon />
        {t("New team")}
      </DialogTrigger>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{t("Create team")}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Title")}
            <input autoFocus className={inputClass} name="title" required />
          </label>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button disabled={pending} type="submit">
              {pending ? t("Creating…") : t("Create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
