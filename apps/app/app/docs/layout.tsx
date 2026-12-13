import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { i18nProvider } from "fumadocs-ui/i18n";
import { RootProvider } from "fumadocs-ui/provider/next";
import { source, translations } from "@/lib/docs";
import { NoNavTitle } from "@/components/no-nav-title";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getLocale } from "@/lib/get-locale";

export default async function Layout({ children }: LayoutProps<"/docs">) {
  const locale = await getLocale();
  return (
    <RootProvider
      i18n={i18nProvider(translations, locale)}
      search={{ options: { api: "/docs/search" } }}
      theme={{ enabled: false }}
    >
      <SiteHeader />
      <DocsLayout
        tree={source.getPageTree(locale)}
        slots={{ navTitle: NoNavTitle }}
        // Dark theme is off for now (RootProvider theme disabled).
        themeSwitch={{ enabled: false }}
      >
        {children}
      </DocsLayout>
      <SiteFooter />
    </RootProvider>
  );
}
