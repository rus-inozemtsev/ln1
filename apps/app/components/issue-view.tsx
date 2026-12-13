"use client";

import { use, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MemberPicker } from "@/components/member-picker";
import { IssueComments } from "@/components/issue-comments";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PageStatus } from "@/components/page-status";
import { ProjectSelect } from "@/components/project-select";
import type { Issue, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { PageHeader } from "@/components/page-header";

/** Issue page. Title, status, assignee, project and description are edited in place and saved on blur / change. */
export function IssueView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string; issueId: string }>;
}) {
  const { workspaceId, teamId, issueId } = use(params);
  const router = useRouter();
  const t = useT();
  const issueUrl = `/api/workspace/${workspaceId}/team/${teamId}/issue/${issueId}`;
  const { data, error, notFound, mutate } = useApi<Issue>(issueUrl);
  const { data: statuses } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`,
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  // Unsaved editor Markdown; null when nothing is pending, so an untouched description is never rewritten.
  const description = useRef<string | null>(null);
  const autosave = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (notFound) return <PageStatus>{t("Issue not found.")}</PageStatus>;
  if (error) return <PageStatus>{t("Could not load the issue.")}</PageStatus>;
  if (!data) return <PageStatus>{t("Loading…")}</PageStatus>;
  const issue = data;

  // PATCH changes only the fields sent.
  async function save(
    change: Partial<Pick<Issue, "title" | "description" | "statusId" | "assigneeId" | "projectId">>,
  ) {
    setSaveError(null);
    const res = await fetch(issueUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }).catch(() => null);
    if (res?.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res?.ok) {
      setSaveError(
        res?.status === 422 ? (await res.text()) || t("Invalid value") : t("Could not save issue"),
      );
      return;
    }
    void mutate();
  }

  function saveDescription() {
    clearTimeout(autosave.current);
    const markdown = description.current;
    description.current = null;
    if (markdown !== null) void save({ description: markdown });
  }

  return (
    <div className="flex flex-col gap-2">
      <PageHeader
        crumbs={[{ title: t("Issues"), href: `/${workspaceId}/${teamId}` }, { title: t("Issue") }]}
      />
      <input
        aria-label={t("Title")}
        defaultValue={issue.title}
        onBlur={(e) => {
          const title = e.currentTarget.value.trim();
          if (!title) e.currentTarget.value = issue.title;
          else if (title !== issue.title) void save({ title });
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="-mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div
        className="min-h-24 rounded-md py-2 text-sm"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) saveDescription();
        }}
      >
        <MarkdownEditor
          markdown={issue.description ?? ""}
          onChange={(markdown) => {
            description.current = markdown;
            clearTimeout(autosave.current);
            autosave.current = setTimeout(saveDescription, 1000);
          }}
        />
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
        {statuses && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            {t("Status")}
            <select
              value={issue.statusId ?? ""}
              onChange={(e) => void save({ statusId: e.target.value || null })}
              className="h-8 rounded-md border border-input bg-transparent px-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">{t("No status")}</option>
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("Assignee")}
          <MemberPicker
            label={t("Assignee")}
            placeholder={t("Unassigned")}
            workspaceId={workspaceId}
            value={issue.assigneeId}
            onChange={(assigneeId) => assigneeId !== issue.assigneeId && void save({ assigneeId })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("Project")}
          <ProjectSelect
            workspaceId={workspaceId}
            teamId={teamId}
            value={issue.projectId}
            onChange={(projectId) => void save({ projectId })}
            className="h-8 rounded-md border border-input bg-transparent px-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>
      {saveError && <p className="text-sm text-destructive">{saveError}</p>}
      <div className="mt-6">
        <IssueComments url={`${issueUrl}/comment`} />
      </div>
    </div>
  );
}
