import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

const SETTINGS_PAGES = [
  { path: "", title: "Teams" },
  { path: "/project", title: "Projects" },
  { path: "/settings/membership", title: "Members" },
  { path: "/settings/telegram", title: "Telegram" },
];

export default function WorkspaceSettingsPage({
  params,
}: PageProps<"/[workspaceId]/settings">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <WorkspaceSettings params={params} />
      </Suspense>
    </main>
  );
}

async function WorkspaceSettings({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: <T>Settings</T> }]} />
      <ul className="flex flex-col">
        {SETTINGS_PAGES.map((page) => (
          <li key={page.path}>
            <Link
              className="hover:bg-muted block rounded-lg px-3 py-2 text-sm font-medium"
              href={`/${workspaceId}${page.path}`}
            >
              <T>{page.title}</T>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
