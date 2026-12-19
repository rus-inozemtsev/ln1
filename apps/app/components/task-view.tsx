"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { use, useCallback, useEffect, useId, useState } from "react";
import { MarkdownEditor } from "@/components/markdown-editor";
import { MemberPicker } from "@/components/member-picker";
import { PageHeader } from "@/components/page-header";
import { ProjectSelect } from "@/components/project-select";
import { QueryStatus } from "@/components/query-status";
import { fileKey, TaskAttachments } from "@/components/task-attachments";
import { TaskComments } from "@/components/task-comments";
import { TaskPlacement } from "@/components/task-placement";
import { TitleInput } from "@/components/title-input";
import { api } from "@/lib/api";
import type { PersonalTask, Status, Task } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useAutosave } from "@/lib/use-autosave";
import { useSend } from "@/lib/use-send";

/**
 * Task page. Title, status, assignee, project and description are edited in place and saved on blur / change.
 * Without a team, a personal task: title and description, then the organization and team to move it to.
 */
export function TaskView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId?: string; taskId: string }>;
}) {
  const { organizationId, teamId, taskId } = use(params);
  const team = teamId
    ? api.organization({ organizationId }).team({ teamId })
    : null;
  const { data, error, mutate } = useApi(
    team ? team.task({ taskId }) : api.personal.task({ taskId })
  );
  // Fetched here, alongside the task, rather than after it loads.
  const { data: statuses } = useApi(team ? team.status : null);

  if (error || !data) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load the task."
        notFound="Task not found."
      />
    );
  }
  return (
    <TaskEditor
      onSaved={mutate}
      organizationId={organizationId}
      statuses={statuses}
      task={data}
      teamId={teamId}
    />
  );
}

/** The API's limit for one uploaded file. */
const MAX_FILE_SIZE = 95 * 1024 * 1024;

const fieldClass =
  "border-input text-foreground focus-visible:ring-ring h-8 rounded-md border bg-transparent px-2 outline-none focus-visible:ring-2";

function TaskEditor({
  task,
  onSaved,
  organizationId,
  teamId,
  statuses,
}: {
  statuses: Status[] | undefined;
  task: Task | PersonalTask;
  onSaved: () => unknown;
  organizationId: string;
  teamId?: string;
}) {
  const send = useSend();
  const router = useRouter();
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
      void send(
        api.organization({ organizationId }).file.log.post({
          ua: navigator.userAgent,
          files: report,
        })
      );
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
        Pick<Task, "title" | "statusId" | "assigneeId" | "projectId"> & {
          description: string;
          organizationId: string;
          teamId: string;
        }
      >
    ) => {
      setSaveError(null);
      const res = await send(
        teamId
          ? api
              .organization({ organizationId })
              .team({ teamId })
              .task({ taskId: task.id })
              .patch(change)
          : api.personal.task({ taskId: task.id }).patch(change)
      );
      if (!res?.data) {
        const message = res?.error?.value;
        setSaveError(
          res?.status === 422
            ? (typeof message === "string" && message) || t("Invalid value")
            : t("Could not save task")
        );
        return;
      }
      const saved = res.data;
      // A personal task that got a team now lives on the team's page.
      if (!teamId && saved.teamId) {
        router.replace(`/${organizationId}/${saved.teamId}/${saved.id}`);
        return;
      }
      void onSaved();
    },
    [task.id, onSaved, send, t, teamId, router, organizationId]
  );
  const onMove = useCallback(
    (_: string, change: { organizationId?: string; teamId?: string }) =>
      void save(change),
    [save]
  );
  const statusColor = statuses?.find((s) => s.id === task.statusId)?.color;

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
      if (next !== task.assigneeId) {
        void save({ assigneeId: next });
      }
    },
    [task.assigneeId, save]
  );

  const onProjectChange = useCallback(
    (next: string | null) => void save({ projectId: next }),
    [save]
  );

  return (
    <div className="flex flex-col gap-2">
      <PageHeader
        crumbs={[
          {
            title: t("Tasks"),
            href: `/${organizationId}/${teamId ?? "personal/task"}`,
          },
          { title: t("Task") },
        ]}
      />
      <TitleInput onSave={saveTitle} value={task.title} />
      {/* shortcut: closing the tab within the debounce loses the last edit, add a beforeunload flush if that bites */}
      <div className="min-h-24 rounded-md py-2 text-sm" ref={description.ref}>
        <MarkdownEditor
          markdown={task.description ?? ""}
          onChange={description.onChange}
        />
      </div>
      {"organizationTitle" in task ? (
        <TaskPlacement onMove={onMove} task={task} />
      ) : null}
      {teamId ? (
        <>
          <TaskAttachments
            onAdd={addPending}
            onOpenChange={onAttachOpenChange}
            onSent={removePending}
            organizationId={organizationId}
            pending={pending}
            problems={problems}
            taskId={task.id}
            teamId={teamId}
          />
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
            {statuses ? (
              <label className="text-muted-foreground flex items-center gap-2 text-sm">
                {t("Status")}
                {statusColor ? (
                  <span
                    className={`size-2.5 shrink-0 rounded-full bg-${statusColor}`}
                  />
                ) : null}
                <select
                  className={fieldClass}
                  onChange={onStatusChange}
                  value={task.statusId ?? ""}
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
                value={task.assigneeId}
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
                value={task.projectId}
              />
            </label>
          </div>
        </>
      ) : null}
      {saveError ? (
        <p className="text-destructive text-sm">{saveError}</p>
      ) : null}
      {teamId ? (
        <div className="mt-6">
          <TaskComments
            organizationId={organizationId}
            taskId={task.id}
            teamId={teamId}
          />
        </div>
      ) : null}
    </div>
  );
}
