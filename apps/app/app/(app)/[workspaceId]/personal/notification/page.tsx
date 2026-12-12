import { Suspense } from "react";
import { NotificationsView } from "@/components/notifications-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function PersonalNotificationsPage({ params }: PageProps<"/[workspaceId]/personal/notification">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <NotificationsView params={params} personal />
      </Suspense>
    </main>
  );
}
