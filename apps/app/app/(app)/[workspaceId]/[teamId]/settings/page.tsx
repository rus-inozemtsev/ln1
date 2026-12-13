import { Suspense } from "react";
import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";

const SETTINGS_PAGES = [
  { slug: "general", title: "General" },
  { slug: "status", title: "Statuses" },
  { slug: "telegram", title: "Telegram" },
];

export default function TeamSettingsPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <TeamSettings params={params} />
      </Suspense>
    </main>
  );
}

async function TeamSettings({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = await params;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: <T>Settings</T> }]} />
      <ul className="flex flex-col">
        {SETTINGS_PAGES.map((page) => (
          <li key={page.slug}>
            <Link
              href={`/${workspaceId}/${teamId}/settings/${page.slug}`}
              className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <T>{page.title}</T>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
