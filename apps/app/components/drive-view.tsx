"use client";

import { FileTextIcon, FolderIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { DriveBreadcrumbs, driveSpace } from "@/components/drive";
import { DriveItemMenu } from "@/components/drive-item-menu";
import { NewFolderDialog } from "@/components/new-folder-dialog";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Document, FolderContents } from "@/lib/api-types";
import { useLocale, useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** A folder (or the top level) of the workspace's, a team's (under its URL) or the user's personal documents: its folders, then its documents. */
export function DriveView({ personal = false }: { personal?: boolean }) {
  // From the router, not the page's `params`: moving between folders keeps this optional catch-all page mounted and it did not re-render.
  const {
    workspaceId,
    teamId,
    folderId: segments,
  } = useParams<{
    workspaceId: string;
    teamId?: string;
    folderId?: string[];
  }>();
  const folderId = segments?.[0] ?? null;
  const { space, base, rootTitle } = driveSpace(workspaceId, personal, teamId);
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const [createError, setCreateError] = useState<string | null>(null);
  const { data, error, notFound, mutate } = useApi<FolderContents>(
    `/api/drive/${space}/folder${folderId ? `/${folderId}` : ""}`
  );

  // Like Google Docs: a new document starts untitled and opens right away.
  const newDocument = useCallback(async () => {
    setCreateError(null);
    const res = await fetch(`/api/drive/${space}/document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: t("Untitled document"), folderId }),
    }).catch(() => null);
    if (res?.status === 401) {
      return router.replace("/signin");
    }
    if (!res?.ok) {
      return setCreateError(t("Could not create document"));
    }
    const created: Document = await res.json();
    router.push(`${base}/document/${created.id}`);
  }, [base, folderId, router, space, t]);
  const refresh = useCallback(() => void mutate(), [mutate]);

  if (notFound) {
    return <PageStatus>{t("Folder not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the folder.")}</PageStatus>;
  }
  if (!data) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-2">
        <DriveBreadcrumbs base={base} path={data.path} rootTitle={rootTitle} />
        <div className="flex items-center gap-1">
          <NewFolderDialog
            onCreated={refresh}
            parentId={folderId}
            space={space}
          />
          <Button onClick={newDocument} size="sm" variant="ghost">
            <PlusIcon />
            {t("New document")}
          </Button>
        </div>
      </div>
      {createError ? (
        <p className="text-destructive text-sm">{createError}</p>
      ) : null}
      {data.folders.length === 0 && data.documents.length === 0 ? (
        <PageStatus>{t("This folder is empty.")}</PageStatus>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr>
              <th className="bg-muted rounded-l-lg px-3 py-2 font-medium">
                {t("Name")}
              </th>
              <th className="bg-muted w-48 px-3 py-2 font-medium">
                {t("Last modified")}
              </th>
              <th className="bg-muted w-10 rounded-r-lg" />
            </tr>
          </thead>
          <tbody>
            {[
              ...data.folders.map((f) => ({
                ...f,
                kind: "folder" as const,
                href: `${base}/folder/${f.id}`,
                icon: FolderIcon,
                updatedAt: null,
              })),
              ...data.documents.map((d) => ({
                ...d,
                kind: "document" as const,
                href: `${base}/document/${d.id}`,
                icon: FileTextIcon,
              })),
            ].map((row) => (
              // The name link stretches over the whole row, so the row is the click target.
              <tr className="group relative" key={row.id}>
                <td className="group-hover:bg-muted rounded-l-lg px-3 py-2">
                  <Link
                    className="flex items-center gap-3 font-medium after:absolute after:inset-0"
                    href={row.href}
                  >
                    <row.icon className="text-muted-foreground size-4 shrink-0" />
                    <span className="truncate">{row.title}</span>
                  </Link>
                </td>
                <td className="text-muted-foreground group-hover:bg-muted px-3 py-2 text-xs">
                  {row.updatedAt
                    ? new Date(row.updatedAt).toLocaleString(locale)
                    : "—"}
                </td>
                {/* Above the row-wide link, so the menu gets its own clicks. */}
                <td className="group-hover:bg-muted relative z-10 rounded-r-lg py-1 pr-1 text-right">
                  <DriveItemMenu
                    item={row}
                    kind={row.kind}
                    onDeleted={refresh}
                    onRenamed={refresh}
                    space={space}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
