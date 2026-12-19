"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { SortableList } from "@/components/sortable-list";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Status, TaskSummary } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/** A personal task has no team and no status title (it is left out of its row). */
type Row = Omit<
  TaskSummary,
  "teamId" | "teamTitle" | "statusTitle" | "statusColor"
> & {
  teamId: string | null;
  statusTitle?: string | null;
  statusColor?: string | null;
  teamTitle?: string;
};

function taskTitle(task: Row) {
  return task.title;
}

/**
 * Tasks as dense rows linking to each task. Given a team's `statuses`, rows are grouped by them;
 * without (tasks of many teams, each with its own statuses) it's one flat list. With `onChange` (one team's tasks only, since the
 * order is per team) rows are reorderable within their group: `onChange(next)` applies the new order
 * locally, `onRevert` reloads after a failed save. `href` overrides where a row links to; `footer` renders
 * under a row, outside its link.
 */
export function TaskList<T extends Row>({
  organizationId,
  tasks,
  statuses,
  showTeam = false,
  onChange,
  onRevert,
  href,
  footer,
}: {
  organizationId: string;
  tasks: T[];
  href?: (task: T) => string;
  footer?: (task: T) => ReactNode;
  statuses?: Status[];
  showTeam?: boolean;
  onChange?: (next: T[]) => void;
  onRevert?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const send = useSend();

  const groups = new Map<string, T[]>(statuses?.map((s) => [s.title, []]));
  if (statuses) {
    for (const task of tasks) {
      const key = task.statusTitle ?? "";
      groups.set(key, [...(groups.get(key) ?? []), task]);
    }
  }

  const link = (task: T) => (
    <Link
      className="hover:bg-muted flex min-w-0 items-center gap-3 rounded-lg py-2 pr-3 pl-2 text-sm"
      href={href?.(task) ?? `/${organizationId}/${task.teamId}/${task.id}`}
    >
      {showTeam ? (
        <span className="text-muted-foreground w-24 shrink-0 truncate text-xs">
          {task.teamTitle}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate font-medium">{task.title}</span>
      {statuses || task.statusTitle === undefined ? null : (
        <span className="text-muted-foreground hidden shrink-0 items-center gap-1.5 text-xs sm:flex">
          {task.statusColor ? (
            <span className={`size-2 rounded-full bg-${task.statusColor}`} />
          ) : null}
          {task.statusTitle ?? t("No status")}
        </span>
      )}
      <Avatar size="sm" title={task.assigneeName ?? t("Unassigned")}>
        <AvatarFallback className="text-[0.625rem]">
          {task.assigneeName
            ? task.assigneeName.slice(0, 2).toUpperCase()
            : "–"}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
  const row = (task: T) =>
    footer ? (
      <>
        {link(task)}
        <div className="pb-2 pl-2">{footer(task)}</div>
      </>
    ) : (
      link(task)
    );

  const newTaskHref = (teamId: string | null, statusId?: string) =>
    `/${organizationId}/${teamId ?? "personal/task"}/new${statusId ? `?status=${statusId}` : ""}`;

  // Rows are grouped by status title, so the group's own tasks tell which group it is.
  const reorder = useCallback(
    async (group: T[]) => {
      const [first] = group;
      // Only one team's rows are reorderable, so they have a team.
      if (!first?.teamId) {
        return;
      }
      const status = first.statusTitle ?? "";
      setError(null);
      // The server keeps one order per team: put the reordered group back among the others.
      const next = [...groups].flatMap(([key, items]) =>
        key === status ? group : items
      );
      onChange?.(next);
      const res = await send(
        api
          .organization({ organizationId })
          .team({ teamId: first.teamId })
          .task.order.put({ ids: next.map((i) => i.id) })
      );
      if (!res?.response.ok) {
        setError(t("Could not save the new order."));
        onRevert?.();
      }
    },
    [groups, onChange, onRevert, send, t, organizationId]
  );

  if (!statuses) {
    return (
      <ul className="flex flex-col">
        {tasks.map((task) => (
          <li key={task.id}>{row(task)}</li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {[...groups].map(([status, items]) => {
        const [first] = items;
        if (!first) {
          return null;
        }
        const color = statuses.find((s) => s.title === status)?.color;
        return (
          <section className="flex flex-col gap-1" key={status}>
            <h2 className="bg-muted flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium">
              {color ? (
                <span
                  className={`size-2.5 shrink-0 rounded-full bg-${color}`}
                />
              ) : null}
              {status || t("No status")}
              <span className="text-muted-foreground font-normal">
                {items.length}
              </span>
              <Link
                aria-label={t("New task")}
                className={buttonVariants({
                  variant: "ghost",
                  size: "icon-xs",
                  className: "ml-auto",
                })}
                href={newTaskHref(
                  first.teamId,
                  statuses.find((s) => s.title === status)?.id
                )}
              >
                <PlusIcon />
              </Link>
            </h2>
            {onChange ? (
              <SortableList
                flat
                items={items}
                label={taskTitle}
                onReorder={reorder}
              >
                {row}
              </SortableList>
            ) : (
              <ul className="flex flex-col">
                {items.map((task) => (
                  <li key={task.id}>{row(task)}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
