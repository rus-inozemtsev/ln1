import { Suspense } from "react";
import Link from "next/link";
import { PageStatus } from "@/components/page-status";

const SETTINGS_PAGES = [{ slug: "statuses", title: "Statuses" }];

export default function TeamSettingsPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${workspaceId}/${teamId}`} className="text-sm text-muted-foreground underline">
          Back to team
        </Link>
        <h1 className="text-2xl font-semibold">Settings</h1>
      </div>
      <ul className="flex flex-col gap-2">
        {SETTINGS_PAGES.map((page) => (
          <li key={page.slug}>
            <Link
              href={`/${workspaceId}/${teamId}/settings/${page.slug}`}
              className="block rounded-lg border px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              {page.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
