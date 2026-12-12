"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { NavMain } from "@/components/nav-main"
import { NavProjects } from "@/components/nav-projects"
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
import { UsersIcon, LayoutGridIcon, Settings2Icon, SquareCheckIcon } from "lucide-react"

type Params = { workspaceId?: string; teamId?: string }

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { workspaceId, teamId } = useParams<Params>()
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace")
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  )

  const navMain = !workspaceId
    ? []
    : teamId
      ? [
          {
            title: "Issues",
            url: `/${workspaceId}/${teamId}`,
            icon: <SquareCheckIcon />,
            isActive: true,
            items: [{ title: "Issues", url: `/${workspaceId}/${teamId}` }],
          },
          {
            title: "Settings",
            url: `/${workspaceId}/${teamId}/settings`,
            icon: <Settings2Icon />,
            items: [
              { title: "Team", url: `/${workspaceId}/${teamId}/settings` },
              { title: "Status", url: `/${workspaceId}/${teamId}/settings/status` },
            ],
          },
        ]
      : [
          {
            title: "Workspace",
            url: `/${workspaceId}`,
            icon: <LayoutGridIcon />,
            isActive: true,
            items: [
              { title: "All issues", url: `/${workspaceId}/issue` },
              { title: "Teams", url: `/${workspaceId}` },
              { title: "Members", url: `/${workspaceId}/settings/membership` },
            ],
          },
        ]

  const teams = (workspace?.teams ?? []).map((team) => ({
    name: team.title,
    url: `/${workspaceId}/${team.id}`,
    icon: <UsersIcon />,
  }))

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <WorkspaceSwitcher workspaces={workspaces ?? []} activeWorkspaceId={workspaceId} />
      </SidebarHeader>
      <SidebarContent>
        {navMain.length > 0 && <NavMain items={navMain} />}
        {teams.length > 0 && <NavProjects label="Teams" projects={teams} />}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
