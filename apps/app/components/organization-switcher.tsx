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
import type { Organization } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

/** Switches between the user's organizations. ⌘/Ctrl+1…9 jumps to the n-th organization. */
export function OrganizationSwitcher({
  organizations,
  activeOrganizationId,
}: {
  organizations: Organization[];
  activeOrganizationId: string | undefined;
}) {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const t = useT();
  const activeOrganization = organizations.find(
    (w) => w.id === activeOrganizationId
  );

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) {
        return;
      }
      const organization = organizations[Number(e.key) - 1];
      if (!organization) {
        return;
      }
      e.preventDefault();
      router.push(`/${organization.id}`);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [organizations, router]);
  const createOrganization = React.useCallback(
    () => router.push("/organization/new"),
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
                {activeOrganization?.title ?? t("Select an organization")}
              </span>
              <span className="truncate text-xs">{t("Organization")}</span>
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
                {t("Organizations")}
              </DropdownMenuLabel>
              {organizations.map((organization, index) => (
                <OrganizationItem
                  index={index}
                  key={organization.id}
                  organization={organization}
                />
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="gap-2 p-2"
                onClick={createOrganization}
              >
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <PlusIcon className="size-4" />
                </div>
                <div className="text-muted-foreground font-medium">
                  {t("Create organization")}
                </div>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function OrganizationItem({
  organization,
  index,
}: {
  organization: Organization;
  index: number;
}) {
  const router = useRouter();
  const open = React.useCallback(
    () => router.push(`/${organization.id}`),
    [router, organization.id]
  );
  return (
    <DropdownMenuItem className="gap-2 p-2" onClick={open}>
      <div className="flex size-6 items-center justify-center rounded-md border">
        <GalleryVerticalEndIcon className="size-3.5" />
      </div>
      {organization.title}
      {index < 9 && <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>}
    </DropdownMenuItem>
  );
}
