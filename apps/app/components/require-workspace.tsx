"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Workspace, WorkspaceWithTeams } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

const LAST_WORKSPACE = "last-workspace";

/**
 * Used on every page with the sidebar. Sends a user without a workspace to `/workspace/new`,
 * and a workspace without a team to `/[workspaceId]/team/new`. Remembers the open workspace,
 * and from `/` opens the last one used, else the first created.
 */
export function RequireWorkspace() {
  const router = useRouter();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace");
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  );
  const noWorkspace = workspaces?.length === 0;
  const noTeam = workspace?.teams.length === 0;

  useEffect(() => {
    if (noWorkspace) {
      router.replace("/workspace/new");
    } else if (noTeam) {
      router.replace(`/${workspaceId}/team/new`);
    }
  }, [noWorkspace, noTeam, workspaceId, router]);

  useEffect(() => {
    if (workspace) {
      localStorage.setItem(LAST_WORKSPACE, workspace.id);
    }
  }, [workspace]);

  useEffect(() => {
    if (workspaceId || !workspaces?.length) {
      return;
    }
    // The API lists workspaces oldest first; the saved one may be gone (left or deleted).
    const last = workspaces.find(
      (w) => w.id === localStorage.getItem(LAST_WORKSPACE)
    );
    router.replace(`/${(last ?? workspaces[0]).id}`);
  }, [workspaceId, workspaces, router]);

  return null;
}
