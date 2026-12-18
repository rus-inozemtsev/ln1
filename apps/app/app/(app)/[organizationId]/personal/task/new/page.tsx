import { Suspense } from "react";
import { CreateTaskForm } from "@/components/create-task-form";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function NewPersonalTaskPage({
  params,
}: PageProps<"/[organizationId]/personal/task/new">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <CreateTaskForm params={params} />
      </Suspense>
    </main>
  );
}
