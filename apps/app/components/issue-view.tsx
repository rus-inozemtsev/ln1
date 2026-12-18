"use client";

import type { ChangeEvent } from "react";
import { use, useCallback, useEffect, useId, useState } from "react";
import { fileKey, IssueAttachments } from "@/components/issue-attachments";
import { IssueComments } from "@/components/issue-comments";
import { MarkdownEditor } from "@/components/markdown-editor";
import { MemberPicker } from "@/components/member-picker";
import { PageHeader } from "@/components/page-header";
import { ProjectSelect } from "@/components/project-select";
import { QueryStatus } from "@/components/query-status";
import { TitleInput } from "@/components/title-input";
import type { Issue, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useAutosave } from "@/lib/use-autosave";
import { useSend } from "@/lib/use-send";

/** Issue page. Title, status, assignee, project and description are edited in place and saved on blur / change. */
export function IssueView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string; issueId: string }>;
}) {
  const { organizationId, teamId, issueId } = use(params);
  const issueUrl = `/api/organization/${organizationId}/team/${teamId}/issue/${issueId}`;
  const { data, error, mutate } = useApi<Issue>(issueUrl);
  // Fetched here, alongside the issue, rather than after it loads.
  const { data: statuses } = useApi<Status[]>(
    `/api/organization/${organizationId}/team/${teamId}/status`
  );

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the issue."
        notFound="Issue not found."
      />
    );
  }
  return (
    <IssueEditor
      issue={data}
      issueUrl={issueUrl}
      onSaved={mutate}
      organizationId={organizationId}
      statuses={statuses}
      teamId={teamId}
    />
  );
}

/** The API's limit for one uploaded file. */
const MAX_FILE_SIZE = 95 * 1024 * 1024;

const fieldClass =
  "border-input text-foreground focus-visible:ring-ring h-8 rounded-md border bg-transparent px-2 outline-none focus-visible:ring-2";

function IssueEditor({
  issue,
  issueUrl,
  onSaved,
  organizationId,
  teamId,
  statuses,
}: {
  statuses: Status[] | undefined;
  issue: Issue;
  issueUrl: string;
  onSaved: () => unknown;
  organizationId: string;
  teamId: string;
}) {
  const send = useSend();
  const t = useT();
  const [saveError, setSaveError] = useState<string | null>(null);
  const assigneeId = useId();
  const projectId = useId();
  // Files waiting in the attach modal; null = modal closed.
  const [pending, setPending] = useState<File[] | null>(null);

  // Why some of the added files are not in `pending`, one line per reason.
  const [problems, setProblems] = useState<string[]>([]);

  // Read into memory at once: the browser may refuse to read a dropped file later, at Send.
  const addPending = useCallback(
    async (added: File[]) => {
      setPending((prev) => prev ?? []);
      // Checked before reading: a huge file must not be pulled into memory.
      const files = added.filter((f) => f.size <= MAX_FILE_SIZE);
      const tooLarge = added.filter((f) => f.size > MAX_FILE_SIZE);
      const failed: string[] = [];
      const report: string[] = [];
      const read = await Promise.all(
        files.map(async (file) => {
          const info = `${file.name} ${file.size}B ${file.type || "-"}`;
          try {
            const bytes = await file.arrayBuffer();
            report.push(`${info} read ok`);
            return new File([bytes], file.name, {
              type: file.type,
              lastModified: file.lastModified,
            });
          } catch (err) {
            failed.push(file.name);
            report.push(`${info} read FAILED ${String(err)}`);
            return null;
          }
        })
      );
      // Temporary diagnostics, to read in the API log.
      void send("POST", `/api/organization/${organizationId}/file/log`, {
        ua: navigator.userAgent,
        files: report,
      });
      const names = (list: string[]) => ({ names: list.join(", ") });
      setProblems([
        ...(tooLarge.length
          ? [
              t(
                "Over 95 MB, not added: {names}",
                names(tooLarge.map((f) => f.name))
              ),
            ]
          : []),
        ...(failed.length
          ? [t("The browser could not read: {names}", names(failed))]
          : []),
      ]);
      setPending((prev) => {
        const all = new Map((prev ?? []).map((f) => [fileKey(f), f]));
        for (const f of read) {
          if (f) {
            all.set(fileKey(f), f);
          }
        }
        return [...all.values()];
      });
    },
    [send, t, organizationId]
  );
  const removePending = useCallback(
    (file: File) =>
      setPending((prev) => prev?.filter((f) => f !== file) ?? null),
    []
  );
  const onAttachOpenChange = useCallback((open: boolean) => {
    setProblems([]);
    setPending((prev) => (open ? (prev ?? []) : null));
  }, []);

  // On the whole page, before the editors see it: images dropped into an editor stay inline there,
  // any other dropped file (and any while the modal is open) goes to the attach modal.
  const modalOpen = pending !== null;
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      // Without this the browser opens a file dropped outside an editor.
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
      }
    };
    const onDrop = (e: DragEvent) => {
      const files = [...(e.dataTransfer?.files ?? [])];
      if (files.length === 0) {
        return;
      }
      const inEditor =
        e.target instanceof Element && e.target.closest(".bn-editor");
      const images = files.every((f) => f.type.startsWith("image/"));
      if (!modalOpen && inEditor && images) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      void addPending(files);
    };
    document.addEventListener("dragover", onDragOver);
    document.addEventListener("drop", onDrop, true);
    return () => {
      document.removeEventListener("dragover", onDragOver);
      document.removeEventListener("drop", onDrop, true);
    };
  }, [addPending, modalOpen]);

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
      const res = await send("PATCH", issueUrl, change);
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
    [issueUrl, onSaved, send, t]
  );

  const saveTitle = useCallback(
    (title: string) => void save({ title }),
    [save]
  );
  const description = useAutosave(
    useCallback(
      (markdown: string) => void save({ description: markdown }),
      [save]
    )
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
          { title: t("Issues"), href: `/${organizationId}/${teamId}` },
          { title: t("Issue") },
        ]}
      />
      <TitleInput onSave={saveTitle} value={issue.title} />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div className="min-h-24 rounded-md py-2 text-sm" ref={description.ref}>
        <MarkdownEditor
          markdown={issue.description ?? ""}
          onChange={description.onChange}
        />
      </div>
      <IssueAttachments
        onAdd={addPending}
        onOpenChange={onAttachOpenChange}
        onSent={removePending}
        organizationId={organizationId}
        pending={pending}
        problems={problems}
        url={`${issueUrl}/attachment`}
      />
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
            organizationId={organizationId}
            placeholder={t("Unassigned")}
            value={issue.assigneeId}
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
            organizationId={organizationId}
            teamId={teamId}
            value={issue.projectId}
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
