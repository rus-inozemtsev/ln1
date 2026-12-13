"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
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
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
  const router = useRouter();
  const t = useT();
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const url = `/api/drive/${space}/${kind}/${item.id}`;

  const close = useCallback(() => {
    setDialog(null);
    setError(null);
    setPending(false);
  }, []);
  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        close();
      }
    },
    [close]
  );
  const openRename = useCallback(() => setDialog("rename"), []);
  const openDelete = useCallback(() => setDialog("delete"), []);

  const send = useCallback(
    async (init: RequestInit, failure: string) => {
      setPending(true);
      setError(null);
      const res = await fetch(url, init).catch(() => null);
      if (res?.status === 401) {
        router.replace("/signin");
        return false;
      }
      if (!res?.ok) {
        setError(failure);
        setPending(false);
        return false;
      }
      close();
      return true;
    },
    [close, router, url]
  );

  const onRename = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const title = String(
        new FormData(e.currentTarget).get("title") ?? ""
      ).trim();
      if (!title) {
        return setError(t("Name is required"));
      }
      if (title === item.title) {
        return close();
      }
      const ok = await send(
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title }),
        },
        t("Could not rename")
      );
      if (ok) {
        onRenamed();
      }
    },
    [close, item.title, onRenamed, send, t]
  );

  const onDelete = useCallback(async () => {
    if (await send({ method: "DELETE" }, t("Could not delete"))) {
      onDeleted();
    }
  }, [onDeleted, send, t]);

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
      <Dialog onOpenChange={onOpenChange} open={dialog === "rename"}>
        <DialogContent>
          <form className="flex flex-col gap-4" onSubmit={onRename}>
            <DialogHeader>
              <DialogTitle>{t("Rename")}</DialogTitle>
            </DialogHeader>
            <label className="flex flex-col gap-1.5 text-sm">
              {t("Name")}
              <input
                autoFocus
                className={inputClass}
                defaultValue={item.title}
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
                {pending ? t("Saving…") : t("Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog onOpenChange={onOpenChange} open={dialog === "delete"}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kind === "folder" ? t("Delete folder") : t("Delete document")}
            </DialogTitle>
            <DialogDescription>
              {kind === "folder"
                ? t(
                    "Delete “{title}”? Everything inside it is deleted too. This cannot be undone.",
                    { title: item.title }
                  )
                : t("Delete “{title}”? This cannot be undone.", {
                    title: item.title,
                  })}
            </DialogDescription>
          </DialogHeader>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button disabled={pending} onClick={onDelete} variant="destructive">
              {pending ? t("Deleting…") : t("Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
