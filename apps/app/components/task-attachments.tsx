"use client";

import { Paperclip, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Attachment } from "@/lib/api-types";
import { useLocale, useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

function formatSize(bytes: number, locale: string) {
  const mb = bytes >= 1024 * 1024;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: mb ? "megabyte" : "kilobyte",
    maximumFractionDigits: mb ? 1 : 0,
  }).format(Math.max(bytes / (mb ? 1024 * 1024 : 1024), mb ? 0 : 1));
}

/** Tells picked files apart; `pending` holds each key once. */
export function fileKey(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

/**
 * A task's attached files, the paperclip that opens the upload modal, and the modal itself.
 * `pending` holds the files picked or dropped but not sent yet; null keeps the modal closed.
 */
export function TaskAttachments({
  organizationId,
  teamId,
  taskId,
  pending,
  problems,
  onAdd,
  onSent,
  onOpenChange,
}: {
  organizationId: string;
  teamId: string;
  taskId: string;
  pending: File[] | null;
  /** Why some added files were left out, ready to show. */
  problems: string[];
  /** Adds files to `pending` and opens the modal. */
  onAdd: (files: File[]) => unknown;
  /** Takes an uploaded file out of `pending`. */
  onSent: (file: File) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const send = useSend();
  const t = useT();
  const locale = useLocale();
  const attachments = api
    .organization({ organizationId })
    .team({ teamId })
    .task({ taskId }).attachment;
  const { data, mutate } = useApi(attachments);

  const onPick = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      void onAdd([...(e.target.files ?? [])]);
      e.target.value = "";
    },
    [onAdd]
  );

  // One request per file: Cloudflare refuses requests over 100 MB.
  const onSubmit = useCallback(async () => {
    const results = await Promise.all(
      (pending ?? []).map(async (file) => {
        const res = await send(attachments.post({ files: [file] }));
        if (res?.response.ok) {
          // A sent file leaves the list, so a retry after a failure does not send it twice.
          onSent(file);
        } else {
          console.error("[attach]", file.name, res?.status ?? "network error");
        }
        return res;
      })
    );
    void mutate();
    if (results.some((res) => res?.status === 422)) {
      return t("Each file must be at most 95 MB");
    }
    if (results.some((res) => !res?.response.ok)) {
      return t("Could not upload files");
    }
  }, [attachments, mutate, onSent, pending, send, t]);

  const remove = useCallback(
    async (id: string) => {
      await send(attachments({ attachmentId: id }).delete());
      void mutate();
    },
    [attachments, mutate, send]
  );

  return (
    <div className="flex flex-col gap-2">
      <FormDialog
        disabled={!pending?.length}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        open={pending !== null}
        pendingLabel={t("Sending…")}
        submitLabel={t("Send")}
        title={t("Attach files")}
        trigger={
          <>
            <Paperclip />
            <span className="sr-only">{t("Attach files")}</span>
          </>
        }
      >
        <label className="border-input text-muted-foreground hover:bg-muted flex cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed px-4 py-8 text-center text-sm">
          {t("Drag one or more files here")}
          <span className="text-xs">{t("or click to choose")}</span>
          <input className="sr-only" multiple onChange={onPick} type="file" />
        </label>
        {pending?.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {pending.map((file) => (
              <li className="flex justify-between gap-2" key={fileKey(file)}>
                <span className="truncate">{file.name}</span>
                <span className="text-muted-foreground shrink-0">
                  {formatSize(file.size, locale)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {problems.map((problem) => (
          <p className="text-destructive text-sm" key={problem}>
            {problem}
          </p>
        ))}
      </FormDialog>
      {data?.length ? (
        <ul className="flex flex-col gap-1 text-sm">
          {data.map((file) => (
            <AttachmentItem
              file={file}
              key={file.id}
              onRemove={remove}
              organizationId={organizationId}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AttachmentItem({
  file,
  organizationId,
  onRemove,
}: {
  file: Attachment;
  organizationId: string;
  onRemove: (id: string) => Promise<void>;
}) {
  const t = useT();
  const locale = useLocale();
  const onClick = useCallback(
    () => void onRemove(file.id),
    [file.id, onRemove]
  );
  return (
    <li className="flex items-center gap-2">
      <Paperclip className="text-muted-foreground size-3.5 shrink-0" />
      <a
        className="truncate hover:underline"
        download={file.name}
        href={`/api/organization/${organizationId}/file/${file.id}`}
      >
        {file.name}
      </a>
      <span className="text-muted-foreground shrink-0">
        {formatSize(file.size, locale)}
      </span>
      <Button
        aria-label={t("Remove {name}", { name: file.name })}
        onClick={onClick}
        size="icon-xs"
        variant="ghost"
      >
        <X />
      </Button>
    </li>
  );
}
