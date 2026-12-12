import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { StatusView } from "@/components/status-view";

export default function TeamStatusesPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/status">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <StatusView params={params} />
      </Suspense>
    </main>
  );
}
