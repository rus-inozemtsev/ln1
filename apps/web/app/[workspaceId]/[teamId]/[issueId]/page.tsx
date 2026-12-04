import { Suspense } from "react";
import { IssueView } from "@/components/issue-view";
import { PageStatus } from "@/components/page-status";

export default function IssuePage({
  params,
}: PageProps<"/[workspaceId]/[teamId]/[issueId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <IssueView params={params} />
      </Suspense>
    </main>
  );
}
