import { Suspense } from "react";
import { DriveView } from "@/components/drive-view";
import { PageStatus } from "@/components/page-status";
import { T } from "@/lib/i18n";

export default function PersonalFolderPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col p-6">
      <Suspense fallback={<PageStatus><T>Loading…</T></PageStatus>}>
        <DriveView personal />
      </Suspense>
    </main>
  );
}
