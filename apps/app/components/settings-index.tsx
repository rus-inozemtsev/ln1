import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

interface SettingsPage {
  path: string;
  title: string;
}

/** A settings page listing its sections; `base` comes from the route params, so it is awaited. */
export function SettingsIndex({
  base,
  pages,
}: {
  base: Promise<string>;
  pages: SettingsPage[];
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <SettingsLinks base={base} pages={pages} />
      </Suspense>
    </main>
  );
}

async function SettingsLinks({
  base,
  pages,
}: {
  base: Promise<string>;
  pages: SettingsPage[];
}) {
  const prefix = await base;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: <T>Settings</T> }]} />
      <ul className="flex flex-col">
        {pages.map((page) => (
          <li key={page.path}>
            <Link
              className="hover:bg-muted block rounded-lg px-3 py-2 text-sm font-medium"
              href={`${prefix}${page.path}`}
            >
              <T>{page.title}</T>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
