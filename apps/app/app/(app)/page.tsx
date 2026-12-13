import { PageHeader } from "@/components/page-header";
import { WorkspaceList } from "@/components/workspace-list";
import { T } from "@/lib/i18n";

export default function Home() {
  return (
    <main className="flex w-full flex-col gap-4 p-4">
      <PageHeader crumbs={[{ title: <T>Workspaces</T> }]} />
      <WorkspaceList />
    </main>
  );
}
