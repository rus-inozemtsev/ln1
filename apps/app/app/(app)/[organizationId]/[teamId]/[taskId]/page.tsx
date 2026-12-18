import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { TaskView } from "@/components/task-view";
import { T } from "@/lib/i18n";

export default function TaskPage({
  params,
}: PageProps<"/[organizationId]/[teamId]/[taskId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <TaskView params={params} />
      </Suspense>
    </main>
  );
}
