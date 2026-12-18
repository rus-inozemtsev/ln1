import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { ProjectView } from "@/components/project-view";
import { T } from "@/lib/i18n";

export default function ProjectPage({
  params,
}: PageProps<"/[organizationId]/project/[projectId]">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <ProjectView params={params} />
      </Suspense>
    </main>
  );
}
