"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { use, useCallback } from "react";
import { IssueList } from "@/components/issue-list";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { buttonVariants } from "@/components/ui/button";
import type { Status, TeamWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function TeamView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<TeamWithIssues>(
    `/api/workspace/${workspaceId}/team/${teamId}`
  );
  const { data: statuses, error: statusesError } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`
  );

  const onChange = useCallback(
    (issues: TeamWithIssues["issues"]) =>
      void mutate((current) => current && { ...current, issues }, {
        revalidate: false,
      }),
    [mutate]
  );
  const onRevert = useCallback(() => void mutate(), [mutate]);

  if (notFound) {
    return <PageStatus>{t("Team not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the team.")}</PageStatus>;
  }
  // Without statuses the list would render flat and unsortable, so wait for them.
  if (!(data && (statuses || statusesError))) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: data.title }, { title: t("Issues") }]}>
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/${data.workspaceId}/${data.id}/new`}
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
          statuses={statuses ?? []}
          workspaceId={data.workspaceId}
        />
      )}
    </div>
  );
}
