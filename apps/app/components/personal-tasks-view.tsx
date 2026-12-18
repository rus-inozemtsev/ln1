"use client";

import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { useCallback, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  Organization,
  OrganizationWithTeams,
  PersonalTask,
} from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const selectClass =
  "h-7 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Under a task: its organization, while none is picked, then a team of it (which moves the task there). */
function TaskPlacement({
  task,
  organizations,
  onMove,
}: {
  task: PersonalTask;
  organizations: Organization[];
  onMove: (
    taskId: string,
    change: { organizationId?: string; teamId?: string }
  ) => void;
}) {
  const t = useT();
  const { data: organization } = useApi<OrganizationWithTeams>(
    task.organizationId ? `/api/organization/${task.organizationId}` : null
  );
  const onOrganization = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) =>
      e.target.value && onMove(task.id, { organizationId: e.target.value }),
    [onMove, task.id]
  );
  const onTeam = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) =>
      e.target.value && onMove(task.id, { teamId: e.target.value }),
    [onMove, task.id]
  );

  if (!task.organizationId) {
    return (
      <select
        aria-label={t("Organization")}
        className={selectClass}
        onChange={onOrganization}
        value=""
      >
        <option value="">{t("Pick an organization")}</option>
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.title}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-xs">
        {task.organizationTitle}
      </span>
      {organization?.teams.length ? (
        <select
          aria-label={t("Team")}
          className={selectClass}
          onChange={onTeam}
          value=""
        >
          <option value="">{t("Move to a team")}</option>
          {organization.teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.title}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}

/** The user's own tasks, outside any team; always assigned to them. */
export function PersonalTasksView() {
  const t = useT();
  const send = useSend();
  const { data, error, mutate } = useApi<PersonalTask[]>("/api/personal/task");
  const { data: organizations = [] } =
    useApi<Organization[]>("/api/organization");
  const [failed, setFailed] = useState<string | null>(null);

  const onCreate = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const title = formValue(form, "title");
      if (!title) {
        return;
      }
      setFailed(null);
      const res = await send("POST", "/api/personal/task", { title });
      if (!res?.ok) {
        setFailed(t("Could not create task"));
        return;
      }
      form.reset();
      await mutate();
    },
    [mutate, send, t]
  );

  const move = useCallback(
    async (
      taskId: string,
      body: { organizationId?: string; teamId?: string }
    ) => {
      setFailed(null);
      const res = await send("PATCH", `/api/personal/task/${taskId}`, body);
      if (!res?.ok) {
        setFailed(t("Could not save task"));
      }
      await mutate();
    },
    [mutate, send, t]
  );

  let content: ReactNode;
  if (error || !data) {
    content = <QueryStatus error={error} failed="Could not load tasks." />;
  } else if (data.length === 0) {
    content = <PageStatus>{t("No tasks yet.")}</PageStatus>;
  } else {
    content = (
      <ul className="flex flex-col gap-1">
        {data.map((task) => (
          <li
            className="flex flex-col gap-1 rounded-lg px-2 py-2"
            key={task.id}
          >
            <span className="text-sm font-medium">{task.title}</span>
            <TaskPlacement
              onMove={move}
              organizations={organizations}
              task={task}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader crumbs={[{ title: t("Tasks") }]} />
      <form className="flex gap-2" onSubmit={onCreate}>
        <Input
          aria-label={t("Title")}
          name="title"
          placeholder={t("New task")}
        />
        <Button type="submit">{t("Create")}</Button>
      </form>
      {failed ? <p className="text-destructive text-sm">{failed}</p> : null}
      {content}
    </div>
  );
}
