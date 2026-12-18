import { Suspense } from "react";
import { OrganizationView } from "@/components/organization-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function OrganizationPage({
  params,
}: PageProps<"/[organizationId]">) {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <OrganizationView params={params} />
      </Suspense>
    </main>
  );
}
