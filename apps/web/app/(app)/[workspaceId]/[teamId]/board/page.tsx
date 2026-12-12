import { Suspense } from "react";
import { BoardView } from "@/components/board-view";
import { PageStatus } from "@/components/page-status";

export default function TeamBoardPage({ params }: PageProps<"/[workspaceId]/[teamId]/board">) {
  return (
    <main className="flex w-full min-w-0 flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <BoardView params={params} />
      </Suspense>
    </main>
  );
}
