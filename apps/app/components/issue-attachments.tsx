"use client";

import { Paperclip, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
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
 * An issue's attached files, the paperclip that opens the upload modal, and the modal itself.
 * `pending` holds the files picked or dropped but not sent yet; null keeps the modal closed.
 */
export function IssueAttachments({
  url,
  workspaceId,
  pending,
  onAdd,
  onOpenChange,
}: {
  url: string;
  workspaceId: string;
  pending: File[] | null;
  /** Adds files to `pending` and opens the modal. */
  onAdd: (files: File[]) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const send = useSend();
  const t = useT();
  const locale = useLocale();
  const { data, mutate } = useApi<Attachment[]>(url);

  const onPick = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      onAdd([...(e.target.files ?? [])]);
      e.target.value = "";
    },
    [onAdd]
  );

  const onSubmit = useCallback(async () => {
    // Temporary diagnostics: uploads from this modal fail before reaching the API, so each step is
    // timed here and the report goes to the API log.
    const report: Record<string, unknown> = { ua: navigator.userAgent };
    // 1. Can the browser still read the files it was given earlier?
    const copies: File[] = [];
    report.files = await Promise.all(
      (pending ?? []).map(async (file) => {
        const info = `${file.name} ${file.size}B ${file.type || "-"}`;
        const at = performance.now();
        try {
          const bytes = await file.arrayBuffer();
          copies.push(new File([bytes], file.name, { type: file.type }));
          return `${info} read ok ${bytes.byteLength}B ${Math.round(performance.now() - at)}ms`;
        } catch (err) {
          return `${info} read FAILED ${String(err)}`;
        }
      })
    );
    // 2. Upload the files as given; 3. if the network fails, the copies read into memory.
    const post = async (files: File[]) => {
      const body = new FormData();
      for (const file of files) {
        body.append("files", file);
      }
      const at = performance.now();
      const res = await fetch(url, { method: "POST", body }).catch(
        (err: unknown) => String(err)
      );
      const ms = Math.round(performance.now() - at);
      const entry = performance
        .getEntriesByType("resource")
        .findLast((e) => e.name.endsWith(url)) as
        | PerformanceResourceTiming
        | undefined;
      return {
        res,
        line: `${typeof res === "string" ? res : res.status} ${ms}ms ${entry?.nextHopProtocol ?? "-"}`,
      };
    };
    let attempt = await post(pending ?? []);
    report.fromDisk = attempt.line;
    if (typeof attempt.res === "string") {
      attempt = await post(copies);
      report.fromMemory = attempt.line;
    }
    console.info("[attach]", report);
    void send("POST", `/api/workspace/${workspaceId}/file/log`, report);
    const { res } = attempt;
    if (typeof res === "string" || !res.ok) {
      return typeof res !== "string" && res.status === 422
        ? t("Each file must be at most 10 MB")
        : t("Could not upload files");
    }
    void mutate();
  }, [mutate, pending, send, t, url, workspaceId]);

  const remove = useCallback(
    async (id: string) => {
      await send("DELETE", `${url}/${id}`);
      void mutate();
    },
    [mutate, send, url]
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
      </FormDialog>
      {data?.length ? (
        <ul className="flex flex-col gap-1 text-sm">
          {data.map((file) => (
            <AttachmentItem
              file={file}
              key={file.id}
              onRemove={remove}
              workspaceId={workspaceId}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AttachmentItem({
  file,
  workspaceId,
  onRemove,
}: {
  file: Attachment;
  workspaceId: string;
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
        href={`/api/workspace/${workspaceId}/file/${file.id}`}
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
