import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { ProjectView } from "@/components/project-view";

export default function ProjectPage({ params }: PageProps<"/[workspaceId]/project/[projectId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <ProjectView params={params} />
      </Suspense>
    </main>
  );
}
