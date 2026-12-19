"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useState } from "react";
import { DriveBreadcrumbs, driveSpace } from "@/components/drive";
import { DriveItemMenu } from "@/components/drive-item-menu";
import { MarkdownEditor } from "@/components/markdown-editor";
import { QueryStatus } from "@/components/query-status";
import { TitleInput } from "@/components/title-input";
import { api } from "@/lib/api";
import type { Document } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useAutosave } from "@/lib/use-autosave";
import { useSend } from "@/lib/use-send";

/** A document of the organization, a team or the user's personal one. Title and content are saved on blur / while typing. */
export function DocumentView({
  params,
  personal = false,
}: {
  params: Promise<{
    organizationId: string;
    teamId?: string;
    documentId: string;
  }>;
  personal?: boolean;
}) {
  const { organizationId, teamId, documentId } = use(params);
  const { space, base, rootTitle } = driveSpace(
    organizationId,
    personal,
    teamId
  );
  const { data, error, mutate } = useApi(
    api.drive({ space }).document({ documentId })
  );

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the document."
        notFound="Document not found."
      />
    );
  }
  return (
    <DocumentEditor
      base={base}
      doc={data}
      mutate={mutate}
      rootTitle={rootTitle}
      space={space}
    />
  );
}

function DocumentEditor({
  base,
  doc,
  mutate,
  rootTitle,
  space,
}: {
  base: string;
  doc: Document;
  mutate: () => unknown;
  rootTitle: string;
  space: string;
}) {
  const router = useRouter();
  const send = useSend();
  const t = useT();
  const [saveError, setSaveError] = useState<string | null>(null);

  // PATCH changes only the fields sent.
  const save = useCallback(
    async (change: { title?: string; content?: string }) => {
      setSaveError(null);
      const res = await send(
        api.drive({ space }).document({ documentId: doc.id }).patch(change)
      );
      if (!res?.response.ok) {
        return setSaveError(t("Could not save document"));
      }
      void mutate();
    },
    [doc.id, mutate, send, space, t]
  );

  const saveTitle = useCallback(
    (title: string) => void save({ title }),
    [save]
  );
  const content = useAutosave(
    useCallback((markdown: string) => void save({ content: markdown }), [save])
  );

  // Back to the folder it was in.
  const onDeleted = useCallback(
    () =>
      router.push(`${base}/folder${doc.folderId ? `/${doc.folderId}` : ""}`),
    [base, doc.folderId, router]
  );
  const onRenamed = useCallback(() => void mutate(), [mutate]);

  return (
    <div className="flex flex-col gap-4">
      <DriveBreadcrumbs
        base={base}
        current={doc.title}
        path={doc.path}
        rootTitle={rootTitle}
      >
        <DriveItemMenu
          item={doc}
          kind="document"
          onDeleted={onDeleted}
          onRenamed={onRenamed}
          space={space}
        />
      </DriveBreadcrumbs>
      {/* Remounted after a rename from the menu, so it shows the new title. */}
      <TitleInput key={doc.title} onSave={saveTitle} value={doc.title} />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div className="min-h-48 rounded-md py-2 text-sm" ref={content.ref}>
        <MarkdownEditor
          markdown={doc.content ?? ""}
          onChange={content.onChange}
        />
      </div>
      {saveError ? (
        <p className="text-destructive text-sm">{saveError}</p>
      ) : null}
    </div>
  );
}
