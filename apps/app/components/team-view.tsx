"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useCallback } from "react";
import { IssueList } from "@/components/issue-list";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { buttonVariants } from "@/components/ui/button";
import type { TeamWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function TeamView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const t = useT();
  const { data, error, mutate } = useApi<TeamWithIssues>(
    `/api/organization/${organizationId}/team/${teamId}`
  );

  const onChange = useCallback(
    (issues: TeamWithIssues["issues"]) =>
      void mutate((current) => current && { ...current, issues }, {
        revalidate: false,
      }),
    [mutate]
  );
  const onRevert = useCallback(() => void mutate(), [mutate]);

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the team."
        notFound="Team not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }, { title: t("Issues") }]}>
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.organizationId}/${data.id}/new`}
        >
          <PlusIcon />
          {t("New issue")}
        </Link>
      </PageHeader>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues yet.")}</PageStatus>
      ) : (
        <IssueList
          issues={data.issues}
          onChange={onChange}
          onRevert={onRevert}
          organizationId={data.organizationId}
          statuses={data.statuses}
        />
      )}
    </div>
  );
}
