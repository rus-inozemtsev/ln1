import { PersonalTasksView } from "@/components/personal-tasks-view";

export default async function PersonalTasksPage({
  params,
}: PageProps<"/[organizationId]/personal/task">) {
  const { organizationId } = await params;
  return (
    <main className="flex w-full flex-col p-4">
      <PersonalTasksView organizationId={organizationId} />
    </main>
  );
}
