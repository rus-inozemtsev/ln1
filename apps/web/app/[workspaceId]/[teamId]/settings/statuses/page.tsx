import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { StatusesView } from "@/components/statuses-view";

export default function TeamStatusesPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/statuses">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <StatusesView params={params} />
      </Suspense>
    </main>
  );
}
