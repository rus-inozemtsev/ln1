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
import { OrganizationSwitcher } from "@/components/organization-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import type {
  Organization,
  OrganizationWithTeams,
  UnreadCount,
} from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { organizationId } = useParams<{ organizationId?: string }>();
  const t = useT();
  const { data: organizations } = useApi<Organization[]>("/api/organization");
  const { data: organization } = useApi<OrganizationWithTeams>(
    organizationId ? `/api/organization/${organizationId}` : null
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

  const navMain = organizationId
    ? [
        {
          title: organization?.title ?? t("Organization"),
          url: `/${organizationId}`,
          icon: <LayoutGridIcon />,
          isActive: true,
          items: [
            {
              title: t("Notifications"),
              url: `/${organizationId}/notification`,
              icon: <BellIcon />,
              badge: unreadWhere((u) => u.organizationId === organizationId),
            },
            {
              title: t("Tasks"),
              url: `/${organizationId}/task`,
              icon: <ListTodoIcon />,
            },
            {
              title: t("Documents"),
              url: `/${organizationId}/folder`,
              icon: <FileTextIcon />,
            },
            {
              title: t("Settings"),
              url: `/${organizationId}/settings`,
              icon: <SettingsIcon />,
            },
          ],
        },
      ]
    : [];

  const teams = (organization?.teams ?? []).map((team) => ({
    title: team.title,
    url: `/${organizationId}/${team.id}`,
    icon: <UsersIcon />,
    isActive: true,
    items: [
      {
        title: t("Notifications"),
        url: `/${organizationId}/${team.id}/notification`,
        icon: <BellIcon />,
        badge: unreadWhere((u) => u.teamId === team.id),
      },
      {
        title: t("Tasks"),
        url: `/${organizationId}/${team.id}`,
        icon: <ListTodoIcon />,
      },
      {
        title: t("Board"),
        url: `/${organizationId}/${team.id}/board`,
        icon: <KanbanIcon />,
      },
      {
        title: t("Documents"),
        url: `/${organizationId}/${team.id}/folder`,
        icon: <FileTextIcon />,
      },
      {
        title: t("Settings"),
        url: `/${organizationId}/${team.id}/settings`,
        icon: <SettingsIcon />,
      },
    ],
  }));

  // The user's own things; the same in every organization, so only the URL prefix changes.
  const personal = organizationId
    ? [
        {
          title: session?.user.name ?? t("Personal"),
          url: `/${organizationId}/personal`,
          icon: <UserIcon />,
          isActive: true,
          items: [
            {
              title: t("Notifications"),
              url: `/${organizationId}/personal/notification`,
              icon: <BellIcon />,
              badge: unreadWhere(() => true),
            },
            {
              title: t("Tasks"),
              url: `/${organizationId}/personal/task`,
              icon: <ListTodoIcon />,
            },
            {
              title: t("Documents"),
              url: `/${organizationId}/personal/folder`,
              icon: <FileTextIcon />,
            },
          ],
        },
      ]
    : [];

  return (
    <Sidebar collapsible="icon" variant="inset" {...props}>
      <SidebarHeader>
        <OrganizationSwitcher
          activeOrganizationId={organizationId}
          organizations={organizations ?? []}
        />
      </SidebarHeader>
      <SidebarContent>
        {personal.length > 0 && (
          <NavMain items={personal} label={t("Personal")} />
        )}
        {navMain.length > 0 && (
          <NavMain items={navMain} label={t("Organization")} />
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
