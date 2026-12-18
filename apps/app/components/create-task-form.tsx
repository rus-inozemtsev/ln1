"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { use, useCallback, useId, useState } from "react";
import { MarkdownEditor } from "@/components/markdown-editor";
import { MemberPicker } from "@/components/member-picker";
import { PageHeader } from "@/components/page-header";
import { ProjectSelect } from "@/components/project-select";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Status, Task } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Create task form; without a team, a personal task (no status, project or assignee pick). On success it navigates to the new task. */
export function CreateTaskForm({
  params,
}: {
  params: Promise<{ organizationId: string; teamId?: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const router = useRouter();
  const send = useSend();
  const t = useT();
  const [description, setDescription] = useState("");
  // undefined until picked: the API then assigns the creator, so show the signed-in user.
  const [assigneeId, setAssigneeId] = useState<string | null | undefined>(
    undefined
  );
  const [projectId, setProjectId] = useState<string | null>(null);
  // `?status=` comes from a board column's or status group's "+".
  const [statusId, setStatusId] = useState<string | null>(
    useSearchParams().get("status")
  );
  const { data: statuses } = useApi<Status[]>(
    teamId ? `/api/organization/${organizationId}/team/${teamId}/status` : null
  );
  const { data: session } = useApi<{ user: { id: string } } | null>(
    "/api/auth/get-session"
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const teamUrl = teamId
    ? `/${organizationId}/${teamId}`
    : `/${organizationId}/personal/task`;
  const projectSelectId = useId();

  const onStatusChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => setStatusId(e.target.value || null),
    []
  );

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const title = formValue(e.currentTarget, "title");
      if (!title) {
        setError(t("Title is required"));
        return;
      }
      setPending(true);
      setError(null);

      const res = teamId
        ? await send(
            "POST",
            `/api/organization/${organizationId}/team/${teamId}/task`,
            { title, description, assigneeId, projectId, statusId }
          )
        : await send("POST", "/api/personal/task", { title, description });
      if (!res?.ok) {
        setError(
          res?.status === 404 ? t("Team not found") : t("Could not create task")
        );
        setPending(false);
        return;
      }
      const task: Task = await res.json();
      router.push(`${teamUrl}/${task.id}`);
    },
    [
      assigneeId,
      description,
      projectId,
      router,
      send,
      statusId,

      t,
      teamId,
      teamUrl,
      organizationId,
    ]
  );

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <PageHeader
        crumbs={[
          { title: t("Tasks"), href: teamUrl },
          { title: t("New task") },
        ]}
      />
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <input autoFocus className={inputClass} name="title" required />
      </label>
      {teamId ? (
        <>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Status")}
            <select
              className={inputClass}
              onChange={onStatusChange}
              value={statusId ?? ""}
            >
              <option value="">{t("No status")}</option>
              {statuses?.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.title}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            {t("Assignee")}
            <MemberPicker
              label={t("Assignee")}
              onChange={setAssigneeId}
              organizationId={organizationId}
              placeholder={t("Unassigned")}
              value={
                assigneeId === undefined
                  ? (session?.user.id ?? null)
                  : assigneeId
              }
            />
          </div>
          <label
            className="flex flex-col gap-1.5 text-sm"
            htmlFor={projectSelectId}
          >
            {t("Project")}
            <ProjectSelect
              className={inputClass}
              id={projectSelectId}
              onChange={setProjectId}
              organizationId={organizationId}
              teamId={teamId}
              value={projectId}
            />
          </label>
        </>
      ) : null}
      <div className="flex flex-col gap-1.5 text-sm">
        {t("Description (optional)")}
        <div className="border-input min-h-40 rounded-md border px-3 py-2">
          <MarkdownEditor onChange={setDescription} />
        </div>
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Link className={buttonVariants({ variant: "outline" })} href={teamUrl}>
          {t("Cancel")}
        </Link>
        <Button disabled={pending} type="submit">
          {pending ? t("Creating…") : t("Create")}
        </Button>
      </div>
    </form>
  );
}
