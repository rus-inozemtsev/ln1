"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { mutate } from "swr";
import type { Workspace, WorkspaceWithTeams } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const LAST_WORKSPACE = "last-workspace";

/**
 * Used on every page with the sidebar. A user without a workspace joins the one of their newest
 * invite, else is sent to `/workspace/new`;
 * a workspace without a team goes to `/[workspaceId]/team/new`. Remembers the open workspace,
 * and from `/` opens the last one used, else the first created.
 */
export function RequireWorkspace() {
  const router = useRouter();
  const send = useSend();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace");
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  );
  const noWorkspace = workspaces?.length === 0;
  const noTeam = workspace?.teams.length === 0;
  const { data: invites } = useApi<{ id: string; workspaceId: string }[]>(
    noWorkspace ? "/api/invite" : null
  );
  const invite = invites?.[0];

  useEffect(() => {
    if (invite) {
      void send("POST", `/api/invite/${invite.id}/accept`).then(async () => {
        await mutate("/api/workspace");
        router.replace(`/${invite.workspaceId}`);
      });
    } else if (noWorkspace && invites) {
      router.replace("/workspace/new");
    } else if (noTeam) {
      router.replace(`/${workspaceId}/team/new`);
    }
  }, [invite, invites, noWorkspace, noTeam, workspaceId, router, send]);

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
