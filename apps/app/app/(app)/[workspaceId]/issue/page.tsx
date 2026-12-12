import { Suspense } from "react";
import { AllIssuesView } from "@/components/all-issues-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function AllIssuesPage({ params }: PageProps<"/[workspaceId]/issue">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <AllIssuesView params={params} />
      </Suspense>
    </main>
  );
}
