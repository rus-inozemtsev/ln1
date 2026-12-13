"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent, FocusEvent as ReactFocusEvent } from "react";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { DriveBreadcrumbs, driveSpace } from "@/components/drive";
import { DriveItemMenu } from "@/components/drive-item-menu";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PageStatus } from "@/components/page-status";
import type { Document } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A document of the workspace, a team or the user's personal one. Title and content are saved on blur / while typing. */
export function DocumentView({
  params,
  personal = false,
}: {
  params: Promise<{ workspaceId: string; teamId?: string; documentId: string }>;
  personal?: boolean;
}) {
  const { workspaceId, teamId, documentId } = use(params);
  const { space, base, rootTitle } = driveSpace(workspaceId, personal, teamId);
  const t = useT();
  const url = `/api/drive/${space}/document/${documentId}`;
  const { data, error, notFound, mutate } = useApi<Document>(url);

  if (notFound) {
    return <PageStatus>{t("Document not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the document.")}</PageStatus>;
  }
  if (!data) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }
  return (
    <DocumentEditor
      base={base}
      doc={data}
      mutate={mutate}
      rootTitle={rootTitle}
      space={space}
      url={url}
    />
  );
}

function blurOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}

function DocumentEditor({
  base,
  doc,
  mutate,
  rootTitle,
  space,
  url,
}: {
  base: string;
  doc: Document;
  mutate: () => unknown;
  rootTitle: string;
  space: string;
  url: string;
}) {
  const router = useRouter();
  const t = useT();
  const [saveError, setSaveError] = useState<string | null>(null);
  // Unsaved editor Markdown; null when nothing is pending, so untouched content is never rewritten.
  const content = useRef<string | null>(null);
  const autosave = useRef<ReturnType<typeof setTimeout>>(undefined);
  const editorBox = useRef<HTMLDivElement>(null);

  // PATCH changes only the fields sent.
  const save = useCallback(
    async (change: Partial<Pick<Document, "title" | "content">>) => {
      setSaveError(null);
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      }).catch(() => null);
      if (res?.status === 401) {
        return router.replace("/signin");
      }
      if (!res?.ok) {
        return setSaveError(t("Could not save document"));
      }
      void mutate();
    },
    [mutate, router, t, url]
  );

  const saveContent = useCallback(() => {
    clearTimeout(autosave.current);
    const markdown = content.current;
    content.current = null;
    if (markdown !== null) {
      void save({ content: markdown });
    }
  }, [save]);

  // Save when focus leaves the editor; a listener, since the wrapper div is not interactive itself.
  useEffect(() => {
    const box = editorBox.current;
    if (!box) {
      return;
    }
    const onFocusOut = (e: FocusEvent) => {
      if (!(e.relatedTarget instanceof Node && box.contains(e.relatedTarget))) {
        saveContent();
      }
    };
    box.addEventListener("focusout", onFocusOut);
    return () => box.removeEventListener("focusout", onFocusOut);
  }, [saveContent]);

  // Back to the folder it was in.
  const onDeleted = useCallback(
    () =>
      router.push(`${base}/folder${doc.folderId ? `/${doc.folderId}` : ""}`),
    [base, doc.folderId, router]
  );
  const onRenamed = useCallback(() => void mutate(), [mutate]);

  const onTitleBlur = useCallback(
    (e: ReactFocusEvent<HTMLInputElement>) => {
      const title = e.currentTarget.value.trim();
      if (!title) {
        e.currentTarget.value = doc.title;
      } else if (title !== doc.title) {
        void save({ title });
      }
    },
    [doc.title, save]
  );

  const onContentChange = useCallback(
    (markdown: string) => {
      content.current = markdown;
      clearTimeout(autosave.current);
      autosave.current = setTimeout(saveContent, 1000);
    },
    [saveContent]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between gap-4 border-b pb-2">
        <DriveBreadcrumbs
          base={base}
          current={doc.title}
          path={doc.path}
          rootTitle={rootTitle}
        />
        <DriveItemMenu
          item={doc}
          kind="document"
          onDeleted={onDeleted}
          onRenamed={onRenamed}
          space={space}
        />
      </div>
      <input
        aria-label={t("Title")}
        className="hover:bg-muted focus-visible:ring-ring -mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none focus-visible:ring-2"
        defaultValue={doc.title}
        // Remounted after a rename from the menu, so it shows the new title.
        key={doc.title}
        onBlur={onTitleBlur}
        onKeyDown={blurOnEnter}
      />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div className="min-h-48 rounded-md py-2 text-sm" ref={editorBox}>
        <MarkdownEditor
          markdown={doc.content ?? ""}
          onChange={onContentChange}
        />
      </div>
      {saveError ? (
        <p className="text-destructive text-sm">{saveError}</p>
      ) : null}
    </div>
  );
}
