import { Suspense } from "react";
import { DocumentView } from "@/components/document-view";
import { PageStatus } from "@/components/page-status";

export default function PersonalDocumentPage({ params }: PageProps<"/[workspaceId]/personal/document/[documentId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <DocumentView params={params} personal />
      </Suspense>
    </main>
  );
}
