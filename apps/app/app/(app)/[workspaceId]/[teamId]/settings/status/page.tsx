import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { StatusView } from "@/components/status-view";

export default function TeamStatusesPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/status">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <StatusView params={params} />
      </Suspense>
    </main>
  );
}
