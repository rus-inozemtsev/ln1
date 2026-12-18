import { Suspense } from "react";
import { DocumentView } from "@/components/document-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function PersonalDocumentPage({
  params,
}: PageProps<"/[organizationId]/personal/document/[documentId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <DocumentView params={params} personal />
      </Suspense>
    </main>
  );
}
