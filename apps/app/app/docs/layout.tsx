import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { i18nProvider } from "fumadocs-ui/i18n";
import { RootProvider } from "fumadocs-ui/provider/next";
import { source, translations } from "@/lib/docs";
import { getLocale } from "@/lib/get-locale";

export default async function Layout({ children }: LayoutProps<"/docs">) {
  const locale = await getLocale();
  return (
    <RootProvider
      i18n={i18nProvider(translations, locale)}
      search={{ options: { api: "/docs/search" } }}
      theme={{ enabled: false }}
    >
      <DocsLayout
        tree={source.getPageTree(locale)}
        nav={{ title: "LN1", url: "/" }}
        githubUrl="https://github.com/rus-inozemtsev/ln1"
        // Dark theme is off for now (RootProvider theme disabled).
        themeSwitch={{ enabled: false }}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
