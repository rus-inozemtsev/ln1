import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { ProjectView } from "@/components/project-view";

export default function ProjectPage({ params }: PageProps<"/[workspaceId]/project/[projectId]">) {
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
