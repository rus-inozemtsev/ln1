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
import { useT } from "@/lib/i18n";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
        setError(t("Name is required"));
        return;
      }
      setPending(true);
      setError(null);
      const res = await fetch(`/api/drive/${space}/folder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, parentId }),
      }).catch(() => null);
      if (res?.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res?.ok) {
        setError(t("Could not create folder"));
        setPending(false);
        return;
      }
      onOpenChange(false);
      onCreated();
    },
    [onCreated, onOpenChange, parentId, router, space, t]
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger render={<Button size="sm" variant="ghost" />}>
        <PlusIcon />
        {t("New folder")}
      </DialogTrigger>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{t("New folder")}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Name")}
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
