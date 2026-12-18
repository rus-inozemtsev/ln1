"use client";

import type { ReactNode } from "react";
import { use } from "react";
import { IssueList } from "@/components/issue-list";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import type { OrganizationIssue } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Every issue in the organization, each with its team. */
export function AllIssuesView({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = use(params);
  const t = useT();
  const { data, error } = useApi<OrganizationIssue[]>(
    `/api/organization/${organizationId}/issue`
  );

  let body: ReactNode;
  if (error || !data) {
    body = (
      <QueryStatus
        error={error}
        failed="Could not load issues."
        notFound="Organization not found."
      />
    );
  } else if (data.length === 0) {
    body = <PageStatus>{t("No issues yet.")}</PageStatus>;
  } else {
    body = <IssueList issues={data} organizationId={organizationId} showTeam />;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Issues") }]} />
      {body}
    </div>
  );
}
