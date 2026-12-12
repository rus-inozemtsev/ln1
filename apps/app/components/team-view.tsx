"use client";

import { use } from "react";
import Link from "next/link";
import { IssueList } from "@/components/issue-list";
import { PageStatus } from "@/components/page-status";
import { buttonVariants } from "@/components/ui/button";
import type { TeamWithIssues } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function TeamView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const { data, error, notFound, mutate } = useApi<TeamWithIssues>(`/api/workspace/${workspaceId}/team/${teamId}`);

  if (notFound) return <PageStatus>{t("Team not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the team.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${data.workspaceId}`} className="text-sm text-muted-foreground underline">
          {t("Back to workspace")}
        </Link>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{data.title}</h1>
          <div className="flex items-center gap-2">
            <Link
              href={`/${data.workspaceId}/${data.id}/settings`}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("Settings")}
            </Link>
            <Link href={`/${data.workspaceId}/${data.id}/new`} className={buttonVariants()}>
              {t("Create issue")}
            </Link>
          </div>
        </div>
      </div>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues yet.")}</PageStatus>
      ) : (
        <IssueList
          workspaceId={data.workspaceId}
          issues={data.issues}
          onChange={(issues) => void mutate({ ...data, issues }, { revalidate: false })}
          onRevert={() => void mutate()}
        />
      )}
    </div>
  );
}
