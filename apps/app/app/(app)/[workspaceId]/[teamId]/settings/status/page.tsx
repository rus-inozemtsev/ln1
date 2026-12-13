import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { StatusView } from "@/components/status-view";

export default function TeamStatusesPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/status">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <StatusView params={params} />
      </Suspense>
    </main>
  );
}
