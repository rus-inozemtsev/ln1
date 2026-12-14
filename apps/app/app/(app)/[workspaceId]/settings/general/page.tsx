import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { WorkspaceGeneralView } from "@/components/workspace-general-view";
import { T } from "@/lib/i18n";

export default function WorkspaceGeneralPage({
  params,
}: PageProps<"/[workspaceId]/settings/general">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <WorkspaceGeneralView params={params} />
      </Suspense>
    </main>
  );
}
