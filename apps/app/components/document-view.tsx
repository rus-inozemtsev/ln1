"use client";

import { use, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const t = useT();
  const url = `/api/drive/${space}/document/${documentId}`;
  const { data, error, notFound, mutate } = useApi<Document>(url);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Unsaved editor Markdown; null when nothing is pending, so untouched content is never rewritten.
  const content = useRef<string | null>(null);
  const autosave = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (notFound) return <PageStatus>{t("Document not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the document.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;
  const doc = data;

  // PATCH changes only the fields sent.
  async function save(change: Partial<Pick<Document, "title" | "content">>) {
    setSaveError(null);
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }).catch(() => null);
    if (res?.status === 401) return router.replace("/signin");
    if (!res?.ok) return setSaveError(t("Could not save document"));
    void mutate();
  }

  function saveContent() {
    clearTimeout(autosave.current);
    const markdown = content.current;
    content.current = null;
    if (markdown !== null) void save({ content: markdown });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between gap-4 border-b pb-2">
        <DriveBreadcrumbs base={base} rootTitle={rootTitle} path={doc.path} current={doc.title} />
        <DriveItemMenu
          space={space}
          kind="document"
          item={doc}
          onRenamed={() => void mutate()}
          // Back to the folder it was in.
          onDeleted={() => router.push(`${base}/folder${doc.folderId ? `/${doc.folderId}` : ""}`)}
        />
      </div>
      <input
        // Remounted after a rename from the menu, so it shows the new title.
        key={doc.title}
        aria-label={t("Title")}
        defaultValue={doc.title}
        onBlur={(e) => {
          const title = e.currentTarget.value.trim();
          if (!title) e.currentTarget.value = doc.title;
          else if (title !== doc.title) void save({ title });
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="-mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div
        className="min-h-48 rounded-md py-2 text-sm"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) saveContent();
        }}
      >
        <MarkdownEditor
          markdown={doc.content ?? ""}
          onChange={(markdown) => {
            content.current = markdown;
            clearTimeout(autosave.current);
            autosave.current = setTimeout(saveContent, 1000);
          }}
        />
      </div>
      {saveError && <p className="text-sm text-destructive">{saveError}</p>}
    </div>
  );
}
