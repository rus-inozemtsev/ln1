"use client";

import { use } from "react";
import Link from "next/link";
import { PlusIcon, SettingsIcon } from "lucide-react";
import { IssueList } from "@/components/issue-list";
import { PageStatus } from "@/components/page-status";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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
  const { data, error, notFound, mutate } = useApi<TeamWithIssues>(`/api/workspace/${workspaceId}/team/${teamId}`);
  const { data: statuses, error: statusesError } = useApi<Status[]>(`/api/workspace/${workspaceId}/team/${teamId}/status`);

  if (notFound) return <PageStatus>{t("Team not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the team.")}</PageStatus>;
  // Without statuses the list would render flat and unsortable, so wait for them.
  if (!data || (!statuses && !statusesError)) return <PageStatus>{t("Loading…")}</PageStatus>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 border-b pb-3">
        <Breadcrumb>
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>{data.title}</BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{t("Issues")}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center gap-1">
          <Link
            href={`/${data.workspaceId}/${data.id}/settings`}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
            aria-label={t("Settings")}
          >
            <SettingsIcon />
          </Link>
          <Link href={`/${data.workspaceId}/${data.id}/new`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <PlusIcon />
            {t("New issue")}
          </Link>
        </div>
      </div>
      {data.issues.length === 0 ? (
        <PageStatus>{t("No issues yet.")}</PageStatus>
      ) : (
        <IssueList
          workspaceId={data.workspaceId}
          issues={data.issues}
          statuses={statuses ?? []}
          onChange={(issues) => void mutate({ ...data, issues }, { revalidate: false })}
          onRevert={() => void mutate()}
        />
      )}
    </div>
  );
}
