import { Suspense } from "react";
import { PageStatus } from "@/components/page-status";
import { ProfileView } from "@/components/profile-view";
import { T } from "@/lib/i18n";

export default function ProfileSettingsPage({
  params,
}: PageProps<"/[organizationId]/settings/profile">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <ProfileView params={params} />
      </Suspense>
    </main>
  );
}
