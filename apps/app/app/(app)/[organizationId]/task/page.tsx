import { Suspense } from "react";
import { AllTasksView } from "@/components/all-tasks-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function AllTasksPage({
  params,
}: PageProps<"/[organizationId]/task">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <AllTasksView params={params} />
      </Suspense>
    </main>
  );
}
