import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { ProjectView } from "@/components/project-view";

export default function ProjectPage({ params }: PageProps<"/[workspaceId]/project/[projectId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <ProjectView params={params} />
      </Suspense>
    </main>
  );
}
