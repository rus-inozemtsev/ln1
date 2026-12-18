import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { ProjectsView } from "@/components/projects-view";
import { T } from "@/lib/i18n";

export default function ProjectsPage({
  params,
}: PageProps<"/[organizationId]/project">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <ProjectsView params={params} />
      </Suspense>
    </main>
  );
}
