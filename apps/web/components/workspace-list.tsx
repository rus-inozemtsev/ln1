"use client";

import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import type { Workspace } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

export function WorkspaceList() {
  const { data, error } = useApi<Workspace[]>("/api/workspaces");

  if (error) return <PageStatus>Could not load workspaces.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;
  if (data.length === 0) return <PageStatus>No workspaces yet.</PageStatus>;

  return (
    <ul className="flex flex-col gap-2">
      {data.map((workspace) => (
        <li key={workspace.id}>
          <Link
            href={`/${workspace.id}`}
            className="block rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
          >
            {workspace.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
