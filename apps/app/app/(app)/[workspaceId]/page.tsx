import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { WorkspaceView } from "@/components/workspace-view";
import { T } from "@/lib/i18n";

export default function WorkspacePage({ params }: PageProps<"/[workspaceId]">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <WorkspaceView params={params} />
      </Suspense>
    </main>
  );
}
