import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";
import { TeamView } from "@/components/team-view";

export default function TeamPage({ params }: PageProps<"/[workspaceId]/[teamId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <TeamView params={params} />
      </Suspense>
    </main>
  );
}
