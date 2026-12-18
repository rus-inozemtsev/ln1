import { Suspense } from "react";
import { AllIssuesView } from "@/components/all-issues-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function AllIssuesPage({
  params,
}: PageProps<"/[organizationId]/issue">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <AllIssuesView params={params} />
      </Suspense>
    </main>
  );
}
