"use client";

import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Status, TaskSummary } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";
import { cn } from "@/lib/utils";

/** Column key for tasks without a status. */
const NONE = "none";

type Columns = Record<string, TaskSummary[]>;

function group(statuses: Status[], tasks: TaskSummary[]): Columns {
  const none: TaskSummary[] = [];
  const columns: Columns = { [NONE]: none };
  for (const s of statuses) {
    columns[s.id] = [];
  }
  for (const task of tasks) {
    (columns[task.statusId ?? NONE] ?? none).push(task);
  }
  return columns;
}

function findColumn(cols: Columns, id: string) {
  return id in cols
    ? id
    : Object.keys(cols).find((key) => cols[key]?.some((i) => i.id === id));
}

/**
 * The team's tasks in one column per status (in status order), plus "No status" when it has tasks.
 * Dragging a card reorders its column or moves it to another status. `onChange` gets the team's tasks
 * in their new order and status; `onRevert` reloads after a failed save.
 */
export function KanbanBoard({
  organizationId,
  teamId,
  statuses,
  tasks,
  onChange,
  onRevert,
}: {
  organizationId: string;
  teamId: string;
  statuses: Status[];
  tasks: TaskSummary[];
  onChange: (tasks: TaskSummary[]) => void;
  onRevert: () => void;
}) {
  // Columns while a drag is in progress; otherwise derived from props.
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const send = useSend();
  const columns = dragColumns ?? group(statuses, tasks);
  const sensors = useSensors(
    // A short move starts a drag, so a plain click still opens the task.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Press and hold on touch, so swiping still scrolls the board.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      setError(null);
      setActiveId(String(active.id));
      setDragColumns(group(statuses, tasks));
    },
    [tasks, statuses]
  );

  // Moving over another column moves the card there right away, so that column makes room for it.
  const onDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) {
      return;
    }
    setDragColumns((cols) => {
      if (!cols) {
        return cols;
      }
      const from = findColumn(cols, String(active.id));
      const to = findColumn(cols, String(over.id));
      if (!(from && to) || from === to) {
        return cols;
      }
      const source = cols[from];
      const target = cols[to];
      const card = source?.find((i) => i.id === active.id);
      if (!(source && target && card)) {
        return cols;
      }
      const overIndex = target.findIndex((i) => i.id === over.id);
      const at = overIndex < 0 ? target.length : overIndex;
      return {
        ...cols,
        [from]: source.filter((i) => i.id !== active.id),
        [to]: [...target.slice(0, at), card, ...target.slice(at)],
      };
    });
  }, []);

  const onDragEnd = useCallback(
    async ({ active, over }: DragEndEvent) => {
      const cols = dragColumns;
      setActiveId(null);
      setDragColumns(null);
      if (!(cols && over)) {
        return;
      }
      const column = findColumn(cols, String(active.id));
      let list = column ? cols[column] : undefined;
      if (!(column && list)) {
        return;
      }
      const from = list.findIndex((i) => i.id === active.id);
      const to = list.findIndex((i) => i.id === over.id);
      if (to >= 0 && to !== from) {
        list = arrayMove(list, from, to);
      }
      const statusId = column === NONE ? null : column;
      const final = {
        ...cols,
        [column]: list.map((i) => ({
          ...i,
          statusId,
          statusTitle: statuses.find((s) => s.id === statusId)?.title ?? null,
          statusColor: statuses.find((s) => s.id === statusId)?.color ?? null,
        })),
      };
      onChange(
        [NONE, ...statuses.map((s) => s.id)].flatMap((key) => final[key] ?? [])
      );
      const res = await send(
        api
          .organization({ organizationId })
          .team({ teamId })
          .task.order.put({ statusId, ids: list.map((i) => i.id) })
      );
      if (!res?.response.ok) {
        setError(t("Could not save the move."));
        onRevert();
      }
    },
    [dragColumns, onChange, onRevert, send, statuses, t, teamId, organizationId]
  );

  const onDragCancel = useCallback(() => {
    setActiveId(null);
    setDragColumns(null);
  }, []);

  const activeTask = activeId
    ? tasks.find((i) => i.id === activeId)
    : undefined;
  const visible = [
    // Decided from the saved tasks, so the column doesn't vanish mid-drag.
    ...(tasks.some(
      (i) => !(i.statusId && statuses.some((s) => s.id === i.statusId))
    )
      ? [{ id: NONE, title: t("No status") }]
      : []),
    ...statuses,
  ];

  return (
    <div className="flex flex-col gap-2">
      <DndContext
        collisionDetection={closestCorners}
        onDragCancel={onDragCancel}
        onDragEnd={onDragEnd}
        onDragOver={onDragOver}
        onDragStart={onDragStart}
        sensors={sensors}
      >
        <div className="flex items-start gap-3 overflow-x-auto pb-2">
          {visible.map((column) => (
            <Column
              color={"color" in column ? column.color : undefined}
              id={column.id}
              key={column.id}
              newHref={`/${organizationId}/${teamId}/new${column.id === NONE ? "" : `?status=${column.id}`}`}
              taskHref={`/${organizationId}/${teamId}`}
              tasks={columns[column.id] ?? []}
              title={column.title}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? <Card className="shadow-lg" task={activeTask} /> : null}
        </DragOverlay>
      </DndContext>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}

function Column({
  id,
  color,
  title,
  tasks,
  taskHref,
  newHref,
}: {
  id: string;
  /** No dot for the "No status" column. */
  color?: string;
  title: string;
  tasks: TaskSummary[];
  /** A task's link is this plus `/<task id>`. */
  taskHref: string;
  /** Creates a task already in this column's status. */
  newHref: string;
}) {
  const t = useT();
  // Lets an empty column accept a card.
  const { setNodeRef } = useDroppable({ id });
  return (
    <section className="bg-muted/50 flex w-64 shrink-0 flex-col gap-2 rounded-lg p-2">
      <h2 className="flex items-center gap-2 px-1 text-sm font-medium">
        {color ? (
          <span className={`size-2.5 shrink-0 rounded-full bg-${color}`} />
        ) : null}
        {title}
        <span className="text-muted-foreground">{tasks.length}</span>
        <Link
          aria-label={t("New task")}
          className={buttonVariants({
            variant: "ghost",
            size: "icon-xs",
            className: "ml-auto",
          })}
          href={newHref}
        >
          <PlusIcon />
        </Link>
      </h2>
      <SortableContext
        id={id}
        items={tasks}
        strategy={verticalListSortingStrategy}
      >
        <ul className="flex min-h-16 flex-col gap-2" ref={setNodeRef}>
          {tasks.map((task) => (
            <SortableCard
              href={`${taskHref}/${task.id}`}
              key={task.id}
              task={task}
            />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableCard({ task, href }: { task: TaskSummary; href: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <Link
        href={href}
        {...attributes}
        {...listeners}
        className="block"
        role={undefined}
      >
        <Card className={cn(isDragging && "opacity-40")} task={task} />
      </Link>
    </li>
  );
}

function Card({ task, className }: { task: TaskSummary; className?: string }) {
  const t = useT();
  return (
    <div
      className={cn(
        "bg-background hover:bg-muted flex flex-col gap-1 rounded-md border px-3 py-2 text-sm",
        className
      )}
    >
      <span className="font-medium">{task.title}</span>
      <span className="text-muted-foreground text-xs">
        {task.assigneeName ?? t("Unassigned")}
      </span>
    </div>
  );
}
