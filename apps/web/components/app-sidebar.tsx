"use client";

import { Suspense, type ComponentProps } from "react";
import { useParams } from "next/navigation";
import { NavLinks } from "@/components/nav-links";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import type { Workspace, WorkspaceWithTeams } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

type Params = { workspaceId?: string; teamId?: string };

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <Suspense>
        <AppSidebarContent />
      </Suspense>
      <SidebarRail />
    </Sidebar>
  );
}

function AppSidebarContent() {
  const { workspaceId, teamId } = useParams<Params>();
  const { data: workspaces } = useApi<Workspace[]>("/api/workspaces");
  const { data: workspace } = useApi<WorkspaceWithTeams>(workspaceId ? `/api/workspaces/${workspaceId}` : null);

  const navigation = !workspaceId
    ? []
    : teamId
      ? [
          { title: "Issues", url: `/${workspaceId}/${teamId}` },
          { title: "Team settings", url: `/${workspaceId}/${teamId}/settings` },
        ]
      : [
          { title: "Teams", url: `/${workspaceId}` },
          { title: "Members", url: `/${workspaceId}/settings/members` },
        ];

  return (
    <>
      <SidebarHeader>
        <TeamSwitcher workspace={workspace} activeTeamId={teamId} />
      </SidebarHeader>
      <SidebarContent>
        {navigation.length > 0 && <NavLinks label={teamId ? "Team" : "Workspace"} items={navigation} />}
        <NavLinks
          label="Projects"
          items={(workspaces ?? []).map((w) => ({ title: w.title, url: `/${w.id}`, active: w.id === workspaceId }))}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </>
  );
}
