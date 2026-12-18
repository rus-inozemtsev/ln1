import { Suspense } from "react";
import { CreateIssueForm } from "@/components/create-issue-form";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function NewIssuePage({
  params,
}: PageProps<"/[organizationId]/[teamId]/new">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <CreateIssueForm params={params} />
      </Suspense>
    </main>
  );
}
