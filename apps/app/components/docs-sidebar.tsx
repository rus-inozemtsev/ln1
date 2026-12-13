"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import type { Folder, Item, Root } from "fumadocs-core/page-tree";
import { BookOpenIcon, FileTextIcon, SearchIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { T, useT } from "@/lib/i18n";

/** The docs page tree in the app's own sidebar. */
export function DocsSidebar({ tree }: { tree: Root }) {
  const t = useT();
  const { setOpenSearch } = useSearchContext();
  // shortcut: top-level pages and one level of folders, separators skipped; enough for today's flat tree.
  const pages = tree.children.filter((node): node is Item => node.type === "page");
  const folders = tree.children.filter((node): node is Folder => node.type === "folder");

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <BookOpenIcon />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">LN1</span>
                <span className="truncate text-xs">
                  <T>Docs</T>
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={t("Search")} onClick={() => setOpenSearch(true)}>
              <SearchIcon />
              <span>
                <T>Search</T>
              </span>
              <kbd className="ml-auto text-xs text-muted-foreground">⌘K</kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <PageGroup label={t("Docs")} pages={pages} />
        {folders.map((folder) => (
          <PageGroup
            key={folder.$id ?? String(folder.name)}
            label={folder.name}
            pages={[folder.index, ...folder.children].filter(
              (node): node is Item => node?.type === "page",
            )}
          />
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

function PageGroup({ label, pages }: { label: React.ReactNode; pages: Item[] }) {
  const pathname = usePathname();
  if (pages.length === 0) return null;
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarMenu>
        {pages.map((page) => (
          <SidebarMenuItem key={page.url}>
            <SidebarMenuButton
              isActive={pathname === page.url}
              tooltip={String(page.name)}
              render={<Link href={page.url} />}
            >
              <FileTextIcon />
              <span>{page.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
