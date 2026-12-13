"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { IssueSummary, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Column key for issues without a status. */
const NONE = "none";

type Columns = Record<string, IssueSummary[]>;

function group(statuses: Status[], issues: IssueSummary[]): Columns {
  const columns: Columns = { [NONE]: [] };
  for (const s of statuses) columns[s.id] = [];
  for (const issue of issues) (columns[issue.statusId ?? NONE] ?? columns[NONE]!).push(issue);
  return columns;
}

/**
 * The team's issues in one column per status (in status order), plus "No status" when it has issues.
 * Dragging a card reorders its column or moves it to another status. `onChange` gets the team's issues
 * in their new order and status; `onRevert` reloads after a failed save.
 */
export function KanbanBoard({
  workspaceId,
  teamId,
  statuses,
  issues,
  onChange,
  onRevert,
}: {
  workspaceId: string;
  teamId: string;
  statuses: Status[];
  issues: IssueSummary[];
  onChange: (issues: IssueSummary[]) => void;
  onRevert: () => void;
}) {
  // Columns while a drag is in progress; otherwise derived from props.
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const columns = dragColumns ?? group(statuses, issues);
  const sensors = useSensors(
    // A short move starts a drag, so a plain click still opens the issue.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Press and hold on touch, so swiping still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findColumn = (cols: Columns, id: string) =>
    id in cols ? id : Object.keys(cols).find((key) => cols[key]!.some((i) => i.id === id));

  function onDragStart({ active }: DragStartEvent) {
    setError(null);
    setActiveId(String(active.id));
    setDragColumns(group(statuses, issues));
  }

  // Moving over another column moves the card there right away, so that column makes room for it.
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    setDragColumns((cols) => {
      if (!cols) return cols;
      const from = findColumn(cols, String(active.id));
      const to = findColumn(cols, String(over.id));
      if (!from || !to || from === to) return cols;
      const card = cols[from]!.find((i) => i.id === active.id)!;
      const target = cols[to]!;
      const overIndex = target.findIndex((i) => i.id === over.id);
      const at = overIndex < 0 ? target.length : overIndex;
      return {
        ...cols,
        [from]: cols[from]!.filter((i) => i.id !== active.id),
        [to]: [...target.slice(0, at), card, ...target.slice(at)],
      };
    });
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    const cols = dragColumns;
    setActiveId(null);
    setDragColumns(null);
    if (!cols || !over) return;
    const column = findColumn(cols, String(active.id))!;
    let list = cols[column]!;
    const from = list.findIndex((i) => i.id === active.id);
    const to = list.findIndex((i) => i.id === over.id);
    if (to >= 0 && to !== from) list = arrayMove(list, from, to);
    const statusId = column === NONE ? null : column;
    const final = {
      ...cols,
      [column]: list.map((i) => ({
        ...i,
        statusId,
        statusTitle: statuses.find((s) => s.id === statusId)?.title ?? null,
      })),
    };
    onChange([NONE, ...statuses.map((s) => s.id)].flatMap((key) => final[key] ?? []));
    const res = await fetch(`/api/workspace/${workspaceId}/team/${teamId}/issue/order`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ statusId, ids: list.map((i) => i.id) }),
    });
    if (!res.ok) {
      setError(t("Could not save the move."));
      onRevert();
    }
  }

  const active = activeId ? issues.find((i) => i.id === activeId) : undefined;
  const visible = [
    // Decided from the saved issues, so the column doesn't vanish mid-drag.
    ...(issues.some((i) => !i.statusId || !statuses.some((s) => s.id === i.statusId))
      ? [{ id: NONE, title: t("No status") }]
      : []),
    ...statuses,
  ];

  return (
    <div className="flex flex-col gap-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null);
          setDragColumns(null);
        }}
      >
        <div className="flex items-start gap-3 overflow-x-auto pb-2">
          {visible.map((column) => (
            <Column
              key={column.id}
              id={column.id}
              title={column.title}
              issues={columns[column.id] ?? []}
              href={(issue) => `/${workspaceId}/${teamId}/${issue.id}`}
              newHref={`/${workspaceId}/${teamId}/new${column.id === NONE ? "" : `?status=${column.id}`}`}
            />
          ))}
        </div>
        <DragOverlay>{active && <Card issue={active} className="shadow-lg" />}</DragOverlay>
      </DndContext>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function Column({
  id,
  title,
  issues,
  href,
  newHref,
}: {
  id: string;
  title: string;
  issues: IssueSummary[];
  href: (issue: IssueSummary) => string;
  /** Creates an issue already in this column's status. */
  newHref: string;
}) {
  const t = useT();
  // Lets an empty column accept a card.
  const { setNodeRef } = useDroppable({ id });
  return (
    <section className="flex w-64 shrink-0 flex-col gap-2 rounded-lg bg-muted/50 p-2">
      <h2 className="flex items-center gap-2 px-1 text-sm font-medium">
        {title}
        <span className="text-muted-foreground">{issues.length}</span>
        <Link
          href={newHref}
          aria-label={t("New issue")}
          className={buttonVariants({ variant: "ghost", size: "icon-xs", className: "ml-auto" })}
        >
          <PlusIcon />
        </Link>
      </h2>
      <SortableContext id={id} items={issues} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-16 flex-col gap-2">
          {issues.map((issue) => (
            <SortableCard key={issue.id} issue={issue} href={href(issue)} />
          ))}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableCard({ issue, href }: { issue: IssueSummary; href: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: issue.id,
  });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <Link href={href} {...attributes} {...listeners} role={undefined} className="block">
        <Card issue={issue} className={cn(isDragging && "opacity-40")} />
      </Link>
    </li>
  );
}

function Card({ issue, className }: { issue: IssueSummary; className?: string }) {
  const t = useT();
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted",
        className,
      )}
    >
      <span className="font-medium">{issue.title}</span>
      <span className="text-xs text-muted-foreground">{issue.assigneeName ?? t("Unassigned")}</span>
    </div>
  );
}
