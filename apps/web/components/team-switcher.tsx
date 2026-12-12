"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDownIcon, LayoutGridIcon, UsersIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import type { WorkspaceWithTeams } from "@/lib/api-types";

/** Switches between the teams of the current workspace. ⌘/Ctrl+1…9 jumps to the n-th team. */
export function TeamSwitcher({
  workspace,
  activeTeamId,
}: {
  workspace: WorkspaceWithTeams | undefined;
  activeTeamId: string | undefined;
}) {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const teams = workspace?.teams ?? [];
  const activeTeam = teams.find((team) => team.id === activeTeamId);

  useEffect(() => {
    if (!workspace) return;
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const team = workspace?.teams[Number(e.key) - 1];
      if (!team) return;
      e.preventDefault();
      router.push(`/${workspace.id}/${team.id}`);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [workspace, router]);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={!workspace}
            render={
              <SidebarMenuButton
                size="lg"
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              />
            }
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <UsersIcon className="size-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">
                {activeTeam?.title ?? (workspace ? "Select a team" : "LN1")}
              </span>
              <span className="truncate text-xs">{workspace?.title ?? "Select a project"}</span>
            </div>
            {workspace && <ChevronsUpDownIcon className="ml-auto" />}
          </DropdownMenuTrigger>
          {workspace && (
            <DropdownMenuContent
              className="w-fit min-w-56"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">Teams</DropdownMenuLabel>
                {teams.map((team, index) => (
                  <DropdownMenuItem
                    key={team.id}
                    onClick={() => router.push(`/${workspace.id}/${team.id}`)}
                    className="gap-2 p-2"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border">
                      <UsersIcon className="size-3.5" />
                    </div>
                    {team.title}
                    {index < 9 && <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push(`/${workspace.id}`)} className="gap-2 p-2">
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <LayoutGridIcon className="size-4" />
                </div>
                <div className="font-medium text-muted-foreground">All teams</div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          )}
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
