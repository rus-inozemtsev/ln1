import { Suspense } from "react";
import { DocumentView } from "@/components/document-view";
import { PageStatus } from "@/components/page-status";

export default function DocumentPage({ params }: PageProps<"/[workspaceId]/document/[documentId]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <DocumentView params={params} />
      </Suspense>
    </main>
  );
}
