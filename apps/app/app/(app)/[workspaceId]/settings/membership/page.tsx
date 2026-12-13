import { Suspense } from "react";
import { MembershipView } from "@/components/membership-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function WorkspaceMembersPage({
  params,
}: PageProps<"/[workspaceId]/settings/membership">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <MembershipView params={params} />
      </Suspense>
    </main>
  );
}
