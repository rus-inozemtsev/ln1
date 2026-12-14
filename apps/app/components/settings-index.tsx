import type { ReactNode } from "react";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { SettingsNav } from "@/components/settings-nav";
import { T } from "@/lib/i18n";

export interface SettingsSection {
  content: ReactNode;
  id: string;
  title: string;
}

/** All settings forms on one page, with a nav of anchors to them, like GitHub's settings. `links` lead to other pages. */
export function SettingsIndex({
  sections,
  links = [],
}: {
  sections: SettingsSection[];
  links?: { href: string; title: string }[];
}) {
  return (
    <main className="flex w-full flex-col gap-4 p-4">
      <PageHeader crumbs={[{ title: <T>Settings</T> }]} />
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <SettingsNav
          items={[
            ...sections.map((s) => ({ href: `#${s.id}`, title: s.title })),
            ...links,
          ]}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          {sections.map((section) => (
            <section
              className="flex scroll-mt-4 flex-col gap-4"
              id={section.id}
              key={section.id}
            >
              <h2 className="border-b pb-2 text-base font-semibold">
                <T>{section.title}</T>
              </h2>
              <Suspense
                fallback={
                  <PageStatus>
                    <T>Loading…</T>
                  </PageStatus>
                }
              >
                {section.content}
              </Suspense>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
