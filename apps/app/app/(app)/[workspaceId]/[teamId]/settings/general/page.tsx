import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { TeamGeneralView } from "@/components/team-general-view";
import { T } from "@/lib/i18n";

export default function TeamGeneralPage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/settings/general">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <TeamGeneralView params={params} />
      </Suspense>
    </main>
  );
}
