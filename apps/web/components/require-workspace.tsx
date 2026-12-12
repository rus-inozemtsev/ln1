"use client"

import { useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import type { Workspace, WorkspaceWithTeams } from "@/lib/api-types"
import { useApi } from "@/lib/use-api"

/**
 * Used on every page with the sidebar. Sends a user without a workspace to `/workspace/new`,
 * and a workspace without a team to `/[workspaceId]/team/new`.
 */
export function RequireWorkspace() {
  const router = useRouter()
  const { workspaceId } = useParams<{ workspaceId?: string }>()
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace")
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  )
  const noWorkspace = workspaces?.length === 0
  const noTeam = workspace?.teams.length === 0

  useEffect(() => {
    if (noWorkspace) router.replace("/workspace/new")
    else if (noTeam) router.replace(`/${workspaceId}/team/new`)
  }, [noWorkspace, noTeam, workspaceId, router])

  return null
}
