import { Suspense } from "react";
import { MembersView } from "@/components/members-view";
import { PageStatus } from "@/components/page-status";

export default function WorkspaceMembersPage({
  params,
}: PageProps<"/[workspaceId]/settings/membership">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <MembersView params={params} />
      </Suspense>
    </main>
  );
}
