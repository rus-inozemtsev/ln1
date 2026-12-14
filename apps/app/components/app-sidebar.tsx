"use client";

import {
  BellIcon,
  FileTextIcon,
  KanbanIcon,
  LayoutGridIcon,
  ListTodoIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useParams } from "next/navigation";
import type * as React from "react";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import type {
  UnreadCount,
  Workspace,
  WorkspaceWithTeams,
} from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const t = useT();
  const { data: workspaces } = useApi<Workspace[]>("/api/workspace");
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    workspaceId ? `/api/workspace/${workspaceId}` : null
  );
  // Same key as NavUser's, so SWR fetches the session once.
  const { data: session } = useApi<{ user: { name: string } }>(
    "/api/auth/get-session"
  );
  const { data: unread = [] } = useApi<UnreadCount[]>(
    "/api/notification/unread",
    {
      refreshInterval: 30_000,
    }
  );
  const unreadWhere = (match: (u: UnreadCount) => boolean) =>
    unread.filter(match).reduce((sum, u) => sum + u.count, 0);

  const navMain = workspaceId
    ? [
        {
          title: workspace?.title ?? t("Workspace"),
          url: `/${workspaceId}`,
          icon: <LayoutGridIcon />,
          isActive: true,
          items: [
            {
              title: t("Notifications"),
              url: `/${workspaceId}/notification`,
              icon: <BellIcon />,
              badge: unreadWhere((u) => u.workspaceId === workspaceId),
            },
            {
              title: t("Issues"),
              url: `/${workspaceId}/issue`,
              icon: <ListTodoIcon />,
            },
            {
              title: t("Documents"),
              url: `/${workspaceId}/folder`,
              icon: <FileTextIcon />,
            },
            {
              title: t("Settings"),
              url: `/${workspaceId}/settings`,
              icon: <SettingsIcon />,
            },
          ],
        },
      ]
    : [];

  const teams = (workspace?.teams ?? []).map((team) => ({
    title: team.title,
    url: `/${workspaceId}/${team.id}`,
    icon: <UsersIcon />,
    isActive: true,
    items: [
      {
        title: t("Notifications"),
        url: `/${workspaceId}/${team.id}/notification`,
        icon: <BellIcon />,
        badge: unreadWhere((u) => u.teamId === team.id),
      },
      {
        title: t("Issues"),
        url: `/${workspaceId}/${team.id}`,
        icon: <ListTodoIcon />,
      },
      {
        title: t("Board"),
        url: `/${workspaceId}/${team.id}/board`,
        icon: <KanbanIcon />,
      },
      {
        title: t("Documents"),
        url: `/${workspaceId}/${team.id}/folder`,
        icon: <FileTextIcon />,
      },
      {
        title: t("Settings"),
        url: `/${workspaceId}/${team.id}/settings`,
        icon: <SettingsIcon />,
      },
    ],
  }));

  // The user's own things; the same in every workspace, so only the URL prefix changes.
  const personal = workspaceId
    ? [
        {
          title: session?.user.name ?? t("Personal"),
          url: `/${workspaceId}/personal`,
          icon: <UserIcon />,
          isActive: true,
          items: [
            {
              title: t("Notifications"),
              url: `/${workspaceId}/personal/notification`,
              icon: <BellIcon />,
              badge: unreadWhere(() => true),
            },
            {
              title: t("Documents"),
              url: `/${workspaceId}/personal/folder`,
              icon: <FileTextIcon />,
            },
          ],
        },
      ]
    : [];

  return (
    <Sidebar collapsible="icon" variant="inset" {...props}>
      <SidebarHeader>
        <WorkspaceSwitcher
          activeWorkspaceId={workspaceId}
          workspaces={workspaces ?? []}
        />
      </SidebarHeader>
      <SidebarContent>
        {personal.length > 0 && (
          <NavMain items={personal} label={t("Personal")} />
        )}
        {navMain.length > 0 && (
          <NavMain items={navMain} label={t("Workspace")} />
        )}
        {teams.length > 0 && <NavMain items={teams} label={t("Teams")} />}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
