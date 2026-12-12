"use client";

import { use, useState } from "react";
import Link from "next/link";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { DeleteStatusDialog } from "@/components/delete-status-dialog";
import { PageStatus } from "@/components/page-status";
import { StatusDialog } from "@/components/status-dialog";
import type { Status } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

export function StatusView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const { data, error, notFound, mutate } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`,
  );
  const refresh = () => void mutate();
  const [orderError, setOrderError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!data || !over || active.id === over.id) return;
    const next = arrayMove(
      data,
      data.findIndex((s) => s.id === active.id),
      data.findIndex((s) => s.id === over.id),
    );
    setOrderError(null);
    void mutate(next, { revalidate: false });
    const res = await fetch(`/api/workspace/${workspaceId}/team/${teamId}/status/order`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: next.map((s) => s.id) }),
    });
    if (!res.ok) {
      setOrderError("Could not save the new order.");
      void mutate();
    }
  }

  const header = (
    <div className="flex flex-col gap-2">
      <Link href={`/${workspaceId}/${teamId}/settings`} className="text-sm text-muted-foreground underline">
        Back to settings
      </Link>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Status</h1>
        {data && <StatusDialog workspaceId={workspaceId} teamId={teamId} onSaved={refresh} />}
      </div>
    </div>
  );

  let body;
  if (notFound) body = <PageStatus>Team not found.</PageStatus>;
  else if (error) body = <PageStatus>Could not load statuses.</PageStatus>;
  else if (!data) body = <PageStatus>Loading…</PageStatus>;
  else if (data.length === 0) body = <PageStatus>No statuses yet.</PageStatus>;
  else
    body = (
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={data} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-2">
            {data.map((status) => (
              <SortableStatus key={status.id} status={status}>
                <StatusDialog workspaceId={workspaceId} teamId={teamId} status={status} onSaved={refresh} />
                <DeleteStatusDialog workspaceId={workspaceId} teamId={teamId} status={status} onDeleted={refresh} />
              </SortableStatus>
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    );

  return (
    <div className="flex flex-col gap-6">
      {header}
      {body}
      {orderError && <p className="text-sm text-destructive">{orderError}</p>}
    </div>
  );
}

/** A status row dragged by its grip handle (mouse, touch or keyboard: Space, arrows, Space). */
function SortableStatus({ status, children }: { status: Status; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: status.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative flex items-center justify-between gap-4 rounded-lg border bg-background px-4 py-3 text-sm font-medium",
        isDragging && "z-10 shadow-md",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Reorder ${status.title}`}
          className="-ml-2 cursor-grab touch-none rounded p-1 text-muted-foreground hover:bg-muted active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        <span className="truncate">{status.title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </li>
  );
}
