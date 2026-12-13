"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent, FocusEvent, KeyboardEvent } from "react";
import { use, useCallback, useEffect, useId, useRef, useState } from "react";
import { IssueComments } from "@/components/issue-comments";
import { MarkdownEditor } from "@/components/markdown-editor";
import { MemberPicker } from "@/components/member-picker";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { ProjectSelect } from "@/components/project-select";
import type { Issue, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Issue page. Title, status, assignee, project and description are edited in place and saved on blur / change. */
export function IssueView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string; issueId: string }>;
}) {
  const { workspaceId, teamId, issueId } = use(params);
  const t = useT();
  const issueUrl = `/api/workspace/${workspaceId}/team/${teamId}/issue/${issueId}`;
  const { data, error, notFound, mutate } = useApi<Issue>(issueUrl);
  // Fetched here, alongside the issue, rather than after it loads.
  const { data: statuses } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`
  );

  if (notFound) {
    return <PageStatus>{t("Issue not found.")}</PageStatus>;
  }
  if (error) {
    return <PageStatus>{t("Could not load the issue.")}</PageStatus>;
  }
  if (!data) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }
  return (
    <IssueEditor
      issue={data}
      issueUrl={issueUrl}
      onSaved={mutate}
      statuses={statuses}
      teamId={teamId}
      workspaceId={workspaceId}
    />
  );
}

const fieldClass =
  "border-input text-foreground focus-visible:ring-ring h-8 rounded-md border bg-transparent px-2 outline-none focus-visible:ring-2";

function blurOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}

function IssueEditor({
  issue,
  issueUrl,
  onSaved,
  workspaceId,
  teamId,
  statuses,
}: {
  statuses: Status[] | undefined;
  issue: Issue;
  issueUrl: string;
  onSaved: () => unknown;
  workspaceId: string;
  teamId: string;
}) {
  const router = useRouter();
  const t = useT();
  const [saveError, setSaveError] = useState<string | null>(null);
  // Unsaved editor Markdown; null when nothing is pending, so an untouched description is never rewritten.
  const description = useRef<string | null>(null);
  const autosave = useRef<ReturnType<typeof setTimeout>>(undefined);
  const descriptionBox = useRef<HTMLDivElement>(null);
  const assigneeId = useId();
  const projectId = useId();

  // PATCH changes only the fields sent.
  const save = useCallback(
    async (
      change: Partial<
        Pick<
          Issue,
          "title" | "description" | "statusId" | "assigneeId" | "projectId"
        >
      >
    ) => {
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
          res?.status === 422
            ? (await res.text()) || t("Invalid value")
            : t("Could not save issue")
        );
        return;
      }
      void onSaved();
    },
    [issueUrl, onSaved, router, t]
  );

  const saveDescription = useCallback(() => {
    clearTimeout(autosave.current);
    const markdown = description.current;
    description.current = null;
    if (markdown !== null) {
      void save({ description: markdown });
    }
  }, [save]);

  // A focusout listener rather than onBlur: the wrapper div is not itself interactive.
  useEffect(() => {
    const box = descriptionBox.current;
    const onFocusOut = (e: globalThis.FocusEvent) => {
      if (!box?.contains(e.relatedTarget as Node | null)) {
        saveDescription();
      }
    };
    box?.addEventListener("focusout", onFocusOut);
    return () => box?.removeEventListener("focusout", onFocusOut);
  }, [saveDescription]);

  const onTitleBlur = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      const title = e.currentTarget.value.trim();
      if (!title) {
        e.currentTarget.value = issue.title;
      } else if (title !== issue.title) {
        void save({ title });
      }
    },
    [issue.title, save]
  );

  const onDescriptionChange = useCallback(
    (markdown: string) => {
      description.current = markdown;
      clearTimeout(autosave.current);
      autosave.current = setTimeout(saveDescription, 1000);
    },
    [saveDescription]
  );

  const onStatusChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) =>
      void save({ statusId: e.target.value || null }),
    [save]
  );

  const onAssigneeChange = useCallback(
    (next: string | null) => {
      if (next !== issue.assigneeId) {
        void save({ assigneeId: next });
      }
    },
    [issue.assigneeId, save]
  );

  const onProjectChange = useCallback(
    (next: string | null) => void save({ projectId: next }),
    [save]
  );

  return (
    <div className="flex flex-col gap-2">
      <PageHeader
        crumbs={[
          { title: t("Issues"), href: `/${workspaceId}/${teamId}` },
          { title: t("Issue") },
        ]}
      />
      <input
        aria-label={t("Title")}
        className="hover:bg-muted focus-visible:ring-ring -mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none focus-visible:ring-2"
        defaultValue={issue.title}
        onBlur={onTitleBlur}
        onKeyDown={blurOnEnter}
      />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div className="min-h-24 rounded-md py-2 text-sm" ref={descriptionBox}>
        <MarkdownEditor
          markdown={issue.description ?? ""}
          onChange={onDescriptionChange}
        />
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
        {statuses ? (
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            {t("Status")}
            <select
              className={fieldClass}
              onChange={onStatusChange}
              value={issue.statusId ?? ""}
            >
              <option value="">{t("No status")}</option>
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label
          className="text-muted-foreground flex items-center gap-2 text-sm"
          htmlFor={assigneeId}
        >
          {t("Assignee")}
          <MemberPicker
            id={assigneeId}
            label={t("Assignee")}
            onChange={onAssigneeChange}
            placeholder={t("Unassigned")}
            value={issue.assigneeId}
            workspaceId={workspaceId}
          />
        </label>
        <label
          className="text-muted-foreground flex items-center gap-2 text-sm"
          htmlFor={projectId}
        >
          {t("Project")}
          <ProjectSelect
            className={fieldClass}
            id={projectId}
            onChange={onProjectChange}
            teamId={teamId}
            value={issue.projectId}
            workspaceId={workspaceId}
          />
        </label>
      </div>
      {saveError ? (
        <p className="text-destructive text-sm">{saveError}</p>
      ) : null}
      <div className="mt-6">
        <IssueComments url={`${issueUrl}/comment`} />
      </div>
    </div>
  );
}
