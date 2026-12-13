"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontalIcon } from "lucide-react";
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

  function close() {
    setDialog(null);
    setError(null);
    setPending(false);
  }

  async function send(init: RequestInit, failure: string) {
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
  }

  async function onRename(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
    if (!title) return setError(t("Name is required"));
    if (title === item.title) return close();
    const ok = await send(
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      },
      t("Could not rename"),
    );
    if (ok) onRenamed();
  }

  async function onDelete() {
    if (await send({ method: "DELETE" }, t("Could not delete"))) onDeleted();
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("Actions for {title}", { title: item.title })}
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setDialog("rename")}>{t("Rename")}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
            {t("Delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={dialog === "rename"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <form onSubmit={onRename} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t("Rename")}</DialogTitle>
            </DialogHeader>
            <label className="flex flex-col gap-1.5 text-sm">
              {t("Name")}
              <input
                name="title"
                required
                autoFocus
                defaultValue={item.title}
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
      <Dialog open={dialog === "delete"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {kind === "folder" ? t("Delete folder") : t("Delete document")}
            </DialogTitle>
            <DialogDescription>
              {kind === "folder"
                ? t(
                    "Delete “{title}”? Everything inside it is deleted too. This cannot be undone.",
                    { title: item.title },
                  )
                : t("Delete “{title}”? This cannot be undone.", { title: item.title })}
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t("Cancel")}
            </DialogClose>
            <Button variant="destructive" onClick={() => void onDelete()} disabled={pending}>
              {pending ? t("Deleting…") : t("Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
