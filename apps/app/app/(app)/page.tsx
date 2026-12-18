import { OrganizationList } from "@/components/organization-list";
import { PageHeader } from "@/components/page-header";
import { T } from "@/lib/i18n";

export default function Home() {
  return (
    <main className="flex w-full flex-col gap-4 p-4">
      <PageHeader crumbs={[{ title: <T>Organizations</T> }]} />
      <OrganizationList />
    </main>
  );
}
