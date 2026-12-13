import { Suspense } from "react";
import { DriveView } from "@/components/drive-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function FolderPage() {
  return (
    <main className="flex w-full flex-col p-4">
      <Suspense
        fallback={
          <PageStatus>
            <T>Loading…</T>
          </PageStatus>
        }
      >
        <DriveView />
      </Suspense>
    </main>
  );
}
