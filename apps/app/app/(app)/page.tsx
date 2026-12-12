import { SignOutButton } from "@/components/sign-out-button";
import { WorkspaceList } from "@/components/workspace-list";
import { T } from "@/lib/i18n";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold"><T>Workspaces</T></h1>
        <SignOutButton />
      </div>
      <WorkspaceList />
    </main>
  );
}
