import { Suspense } from "react";
import { CreateIssueForm } from "@/components/create-issue-form";
import { PageStatus } from "@/components/page-status";

export default function NewIssuePage({ params }: PageProps<"/[workspaceId]/[teamId]/new">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <CreateIssueForm params={params} />
      </Suspense>
    </main>
  );
}
