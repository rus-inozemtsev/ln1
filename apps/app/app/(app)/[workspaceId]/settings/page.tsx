import { Suspense } from "react";
import Link from "next/link";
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
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${workspaceId}`} className="text-sm text-muted-foreground underline">
          <T>Back to workspace</T>
        </Link>
        <h1 className="text-2xl font-semibold"><T>Settings</T></h1>
      </div>
      <ul className="flex flex-col gap-2">
        {SETTINGS_PAGES.map((page) => (
          <li key={page.path}>
            <Link
              href={`/${workspaceId}${page.path}`}
              className="block rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              <T>{page.title}</T>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
