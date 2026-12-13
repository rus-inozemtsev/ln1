"use client";

import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import type { Workspace } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function WorkspaceList() {
  const { data, error } = useApi<Workspace[]>("/api/workspace");
  const t = useT();

  if (error) {
    return <PageStatus>{t("Could not load workspaces.")}</PageStatus>;
  }
  // An empty list is about to be redirected to /workspace/new by RequireWorkspace.
  if (!data || data.length === 0) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <ul className="flex flex-col">
      {data.map((workspace) => (
        <li key={workspace.id}>
          <Link
            className="hover:bg-muted block truncate rounded-lg px-3 py-2 text-sm font-medium"
            href={`/${workspace.id}`}
          >
            {workspace.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
