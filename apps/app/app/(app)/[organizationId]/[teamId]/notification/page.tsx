import { Suspense } from "react";
import { NotificationsView } from "@/components/notifications-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function TeamNotificationsPage({
  params,
}: PageProps<"/[organizationId]/[teamId]/notification">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <NotificationsView params={params} />
      </Suspense>
    </main>
  );
}
