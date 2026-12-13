import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { TeamView } from "@/components/team-view";

export default function TeamPage({ params }: PageProps<"/[workspaceId]/[teamId]">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <TeamView params={params} />
      </Suspense>
    </main>
  );
}
