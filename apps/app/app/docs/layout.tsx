import { i18nProvider } from "fumadocs-ui/i18n";
import { RootProvider } from "fumadocs-ui/provider/next";
import { DocsSidebar } from "@/components/docs-sidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { source, translations } from "@/lib/docs";
import { getLocale } from "@/lib/get-locale";

/** The docs in the app's own shell (the same sidebar and inset as the app); Fumadocs only renders the content and search. */
export default async function Layout({ children }: LayoutProps<"/docs">) {
  const locale = await getLocale();
  return (
    <RootProvider
      i18n={i18nProvider(translations, locale)}
      search={{ options: { api: "/docs/search" } }}
      theme={{ enabled: false }}
    >
      <SidebarProvider>
        <DocsSidebar tree={source.getPageTree(locale)} />
        <SidebarInset className="min-w-0">
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator
                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
                orientation="vertical"
              />
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </RootProvider>
  );
}
