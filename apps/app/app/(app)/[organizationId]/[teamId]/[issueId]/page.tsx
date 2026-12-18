import { Suspense } from "react";
import { IssueView } from "@/components/issue-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function IssuePage({
  params,
}: PageProps<"/[organizationId]/[teamId]/[issueId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <IssueView params={params} />
      </Suspense>
    </main>
  );
}
