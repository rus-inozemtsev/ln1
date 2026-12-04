import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { WorkspaceView } from "@/components/workspace-view";

export default function WorkspacePage({ params }: PageProps<"/[workspaceId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <WorkspaceView params={params} />
      </Suspense>
    </main>
  );
}
