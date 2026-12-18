import { Suspense } from "react";
import { BoardView } from "@/components/board-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function TeamBoardPage({
  params,
}: PageProps<"/[organizationId]/[teamId]/board">) {
  return (
    <main className="flex w-full min-w-0 flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <BoardView params={params} />
      </Suspense>
    </main>
  );
}
