"use client";

import type { DragEndEvent } from "@dnd-kit/core";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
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
import { GripVertical } from "lucide-react";
import { useCallback } from "react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Bordered rows reordered by a grip handle (mouse, touch, or keyboard: Space, arrows, Space).
 * `onReorder` gets the whole list in its new order.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  label,
  flat = false,
  children,
}: {
  items: T[];
  onReorder: (next: T[]) => void;
  /** Accessible name of an item, for its handle. */
  label: (item: T) => string;
  /** Borderless rows with no gap, for dense lists. */
  flat?: boolean;
  /** Row content, right of the handle. */
  children: (item: T) => React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) {
        return;
      }
      onReorder(
        arrayMove(
          items,
          items.findIndex((i) => i.id === active.id),
          items.findIndex((i) => i.id === over.id)
        )
      );
    },
    [items, onReorder]
  );

  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      sensors={sensors}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ul className={cn("flex flex-col", !flat && "gap-2")}>
          {items.map((item) => (
            <SortableRow
              flat={flat}
              id={item.id}
              key={item.id}
              label={label(item)}
            >
              {children(item)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  id,
  label,
  flat,
  children,
}: {
  id: string;
  label: string;
  flat: boolean;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const t = useT();
  return (
    <li
      className={cn(
        "bg-background relative flex items-center overflow-hidden rounded-lg text-sm font-medium",
        !flat && "border",
        isDragging && "z-10 shadow-md"
      )}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <button
        aria-label={t("Reorder {label}", { label })}
        className="text-muted-foreground hover:bg-muted ml-2 shrink-0 cursor-grab touch-none rounded p-1 active:cursor-grabbing"
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
