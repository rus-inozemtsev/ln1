"use client";

import {
  ChevronsUpDownIcon,
  GalleryVerticalEndIcon,
  PlusIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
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
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { Workspace } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

/** Switches between the user's workspaces. ⌘/Ctrl+1…9 jumps to the n-th workspace. */
export function WorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
}: {
  workspaces: Workspace[];
  activeWorkspaceId: string | undefined;
}) {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const t = useT();
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) {
        return;
      }
      const workspace = workspaces[Number(e.key) - 1];
      if (!workspace) {
        return;
      }
      e.preventDefault();
      router.push(`/${workspace.id}`);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [workspaces, router]);
  const createWorkspace = React.useCallback(
    () => router.push("/workspace/new"),
    [router]
  );

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                size="lg"
              />
            }
          >
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
              <GalleryVerticalEndIcon />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">
                {activeWorkspace?.title ?? t("Select a workspace")}
              </span>
              <span className="truncate text-xs">{t("Workspace")}</span>
            </div>
            <ChevronsUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-fit"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground text-xs">
                {t("Workspaces")}
              </DropdownMenuLabel>
              {workspaces.map((workspace, index) => (
                <WorkspaceItem
                  index={index}
                  key={workspace.id}
                  workspace={workspace}
                />
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="gap-2 p-2" onClick={createWorkspace}>
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <PlusIcon className="size-4" />
                </div>
                <div className="text-muted-foreground font-medium">
                  {t("Create workspace")}
                </div>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function WorkspaceItem({
  workspace,
  index,
}: {
  workspace: Workspace;
  index: number;
}) {
  const router = useRouter();
  const open = React.useCallback(
    () => router.push(`/${workspace.id}`),
    [router, workspace.id]
  );
  return (
    <DropdownMenuItem className="gap-2 p-2" onClick={open}>
      <div className="flex size-6 items-center justify-center rounded-md border">
        <GalleryVerticalEndIcon className="size-3.5" />
      </div>
      {workspace.title}
      {index < 9 && <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>}
    </DropdownMenuItem>
  );
}
