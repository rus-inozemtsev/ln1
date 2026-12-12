import { Suspense } from "react";
import { DriveView } from "@/components/drive-view";
import { PageStatus } from "@/components/page-status";

export default function PersonalFolderPage({ params }: PageProps<"/[workspaceId]/personal/folder/[[...folderId]]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col p-6">
      <Suspense fallback={<PageStatus>Loading…</PageStatus>}>
        <DriveView params={params} personal />
      </Suspense>
    </main>
  );
}
