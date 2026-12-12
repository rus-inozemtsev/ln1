"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileTextIcon, FolderIcon } from "lucide-react";
import { DriveBreadcrumbs, driveSpace } from "@/components/drive";
import { NewFolderDialog } from "@/components/new-folder-dialog";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Document, FolderContents } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

const tileClass = "flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted";

/** A folder (or the top level) of the workspace's or the user's personal documents: its folders, then its documents. */
export function DriveView({
  params,
  personal = false,
}: {
  params: Promise<{ workspaceId: string; folderId?: string[] }>;
  personal?: boolean;
}) {
  const { workspaceId, folderId: segments } = use(params);
  const folderId = segments?.[0] ?? null;
  const { space, base, rootTitle } = driveSpace(workspaceId, personal);
  const router = useRouter();
  const [createError, setCreateError] = useState<string | null>(null);
  const { data, error, notFound, mutate } = useApi<FolderContents>(
    `/api/drive/${space}/folder${folderId ? `/${folderId}` : ""}`,
  );

  // Like Google Docs: a new document starts untitled and opens right away.
  async function newDocument() {
    setCreateError(null);
    const res = await fetch(`/api/drive/${space}/document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled document", folderId }),
    }).catch(() => null);
    if (res?.status === 401) return router.replace("/signin");
    if (!res?.ok) return setCreateError("Could not create document");
    const created: Document = await res.json();
    router.push(`${base}/document/${created.id}`);
  }

  if (notFound) return <PageStatus>Folder not found.</PageStatus>;
  if (error) return <PageStatus>Could not load the folder.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <DriveBreadcrumbs base={base} rootTitle={rootTitle} path={data.path} />
        <div className="flex gap-2">
          <NewFolderDialog space={space} parentId={folderId} onCreated={() => void mutate()} />
          <Button onClick={() => void newDocument()}>New document</Button>
        </div>
      </div>
      {createError && <p className="text-sm text-destructive">{createError}</p>}
      {data.folders.length === 0 && data.documents.length === 0 ? (
        <PageStatus>This folder is empty.</PageStatus>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.folders.map((folder) => (
            <li key={folder.id}>
              <Link href={`${base}/folder/${folder.id}`} className={tileClass}>
                <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{folder.title}</span>
              </Link>
            </li>
          ))}
          {data.documents.map((doc) => (
            <li key={doc.id}>
              <Link href={`${base}/document/${doc.id}`} className={tileClass}>
                <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{doc.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
