"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { WorkspaceSwitcher } from "@/components/workspace-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"
import type { Workspace, WorkspaceWithTeams } from "@/lib/api-types"
import { useApi } from "@/lib/use-api"
import { UsersIcon, LayoutGridIcon, UserIcon } from "lucide-react"

type Params = { workspaceId?: string; teamId?: string }

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { workspaceId, teamId } = useParams<Params>()
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace")
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  )

  const navMain = workspaceId
    ? [
        {
          title: "Workspace",
          url: `/${workspaceId}`,
          icon: <LayoutGridIcon />,
          isActive: true,
          items: [
            { title: "All issues", url: `/${workspaceId}/issue` },
            { title: "Projects", url: `/${workspaceId}/project` },
            { title: "Documents", url: `/${workspaceId}/folder` },
            { title: "Teams", url: `/${workspaceId}` },
            { title: "Members", url: `/${workspaceId}/settings/membership` },
          ],
        },
      ]
    : []

  const teams = (workspace?.teams ?? []).map((team) => ({
    title: team.title,
    url: `/${workspaceId}/${team.id}`,
    icon: <UsersIcon />,
    isActive: team.id === teamId,
    items: [
      { title: "Team issues", url: `/${workspaceId}/${team.id}` },
      { title: "Board", url: `/${workspaceId}/${team.id}/board` },
      { title: "Statuses", url: `/${workspaceId}/${team.id}/settings/status` },
    ],
  }))

  // The user's own things; the same in every workspace, so only the URL prefix changes.
  const personal = workspaceId
    ? [
        {
          title: "Personal",
          url: `/${workspaceId}/personal`,
          icon: <UserIcon />,
          isActive: true,
          items: [{ title: "Documents", url: `/${workspaceId}/personal/folder` }],
        },
      ]
    : []

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <WorkspaceSwitcher workspaces={workspaces ?? []} activeWorkspaceId={workspaceId} />
      </SidebarHeader>
      <SidebarContent>
        {navMain.length > 0 && <NavMain label="Workspace" items={navMain} />}
        {teams.length > 0 && <NavMain label="Teams" items={teams} />}
        {personal.length > 0 && <NavMain label="Personal" items={personal} />}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
