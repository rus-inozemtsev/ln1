import { SignOutButton } from "@/components/sign-out-button";
import { WorkspaceList } from "@/components/workspace-list";
import { T } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";

export default function Home() {
  return (
    <main className="flex w-full flex-col gap-4 p-4">
      <PageHeader crumbs={[{ title: <T>Workspaces</T> }]}>
        <SignOutButton />
      </PageHeader>
      <WorkspaceList />
    </main>
  );
}
