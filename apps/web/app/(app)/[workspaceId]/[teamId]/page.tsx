import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { TeamView } from "@/components/team-view";

export default function TeamPage({ params }: PageProps<"/[workspaceId]/[teamId]">) {
  return (
    <main className="flex w-full min-w-0 flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <TeamView params={params} />
      </Suspense>
    </main>
  );
}
