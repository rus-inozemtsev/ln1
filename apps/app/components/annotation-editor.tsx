"use client";

import type Konva from "konva";
import {
  Circle as CircleIcon,
  Highlighter,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import type {
  ChangeEvent,
  MouseEvent,
  KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  Arrow,
  Circle,
  Ellipse,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import { Button } from "@/components/ui/button";
import type { Annotation, AnnotationColor, Shape } from "@/lib/annotation";
import {
  ANNOTATION_FONT,
  ANNOTATION_LINE_HEIGHT,
  ARROW_HEAD,
  annotationColors,
  HIGHLIGHT_OPACITY,
} from "@/lib/annotation";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Tool = "select" | Shape["type"];
type Change = (s: Shape) => Shape;
type KonvaEvent = Konva.KonvaEventObject<Event>;

const TOOLS: { tool: Tool; label: string; Icon: typeof Square }[] = [
  { tool: "select", label: "Select", Icon: MousePointer2 },
  { tool: "arrow", label: "Arrow", Icon: MoveUpRight },
  { tool: "rect", label: "Rectangle", Icon: Square },
  { tool: "ellipse", label: "Ellipse", Icon: CircleIcon },
  { tool: "highlight", label: "Highlight", Icon: Highlighter },
  { tool: "pen", label: "Pen", Icon: Pencil },
  { tool: "text", label: "Text", Icon: Type },
];

const SWATCHES: Record<AnnotationColor, string> = {
  red: "bg-red-500",
  amber: "bg-amber-400",
  emerald: "bg-emerald-500",
  blue: "bg-blue-500",
  black: "bg-neutral-950",
  white: "bg-white",
};
const COLORS = Object.keys(SWATCHES) as AnnotationColor[];

/** Stroke widths, as fractions of the image's width; text is `TEXT_SCALE` times larger. */
const WIDTHS = [
  { label: "S", width: 0.002 },
  { label: "M", width: 0.004 },
  { label: "L", width: 0.008 },
];
const TEXT_SCALE = 6;
/** Shapes smaller than this (a fraction of the image) are stray clicks. */
const MIN_SIZE = 0.005;
/** The schema caps a pen stroke at 4000 numbers. */
const MAX_PEN_POINTS = 4000;
/** Shapes and handles stay this easy to hit, in screen pixels, however far the image is scaled down. */
const HIT_PX = 12;

const SHADOW = {
  shadowColor: "black",
  shadowBlur: 3,
  shadowOffsetY: 1,
  shadowOpacity: 0.45,
};

const RESIZABLE = new Set<Shape["type"]>([
  "rect",
  "ellipse",
  "highlight",
  "text",
]);

// Undo and redo keep whole snapshots: an annotation is a few dozen small shapes.
interface History {
  future: Shape[][];
  past: Shape[][];
  shapes: Shape[];
}
type Action =
  | { type: "add"; shape: Shape }
  | { type: "update"; id: string; change: Change }
  | { type: "remove"; id: string }
  | { type: "undo" }
  | { type: "redo" };

function edited(shapes: Shape[], a: Action) {
  switch (a.type) {
    case "add":
      return [...shapes, a.shape];
    case "update":
      return shapes.map((s) => (s.id === a.id ? a.change(s) : s));
    case "remove":
      return shapes.filter((s) => s.id !== a.id);
    default:
      return shapes;
  }
}

function historyReducer(h: History, a: Action): History {
  if (a.type === "undo") {
    const prev = h.past.at(-1);
    return prev
      ? {
          shapes: prev,
          past: h.past.slice(0, -1),
          future: [h.shapes, ...h.future],
        }
      : h;
  }
  if (a.type === "redo") {
    const [next, ...rest] = h.future;
    return next
      ? { shapes: next, past: [...h.past, h.shapes], future: rest }
      : h;
  }
  return {
    shapes: edited(h.shapes, a),
    past: [...h.past, h.shapes],
    future: [],
  };
}

/** A box drawn from any corner, as one with a positive width and height. */
function normalized(s: Shape): Shape {
  if (s.type !== "rect" && s.type !== "ellipse" && s.type !== "highlight") {
    return s;
  }
  return {
    ...s,
    x: Math.min(s.x, s.x + s.w),
    y: Math.min(s.y, s.y + s.h),
    w: Math.abs(s.w),
    h: Math.abs(s.h),
  };
}

function isTooSmall(s: Shape) {
  switch (s.type) {
    case "arrow":
      return Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < MIN_SIZE;
    case "pen":
      return s.points.length < 4;
    case "text":
      return false;
    default:
      return Math.abs(s.w) < MIN_SIZE && Math.abs(s.h) < MIN_SIZE;
  }
}

/** `s` moved by (dx, dy). */
function movedBy(s: Shape, dx: number, dy: number): Shape {
  switch (s.type) {
    case "arrow":
      return {
        ...s,
        x1: s.x1 + dx,
        y1: s.y1 + dy,
        x2: s.x2 + dx,
        y2: s.y2 + dy,
      };
    case "pen":
      return {
        ...s,
        points: s.points.map((v, i) => v + (i % 2 === 0 ? dx : dy)),
      };
    default:
      return { ...s, x: s.x + dx, y: s.y + dy };
  }
}

/** `s` after the transformer scaled it by (sx, sy) and left its node at (x, y). */
function resized(
  s: Shape,
  x: number,
  y: number,
  sx: number,
  sy: number
): Shape {
  switch (s.type) {
    case "text":
      return { ...s, x, y, size: s.size * sx };
    case "ellipse": {
      // An ellipse's node sits at its centre.
      const w = s.w * sx;
      const h = s.h * sy;
      return { ...s, x: x - w / 2, y: y - h / 2, w, h };
    }
    case "rect":
    case "highlight":
      return { ...s, x, y, w: s.w * sx, h: s.h * sy };
    default:
      return s;
  }
}

/** The shape's top-left (its centre for an ellipse) or, for lines, (0, 0): where its node starts. */
function nodeOrigin(s: Shape) {
  switch (s.type) {
    case "arrow":
    case "pen":
      return { x: 0, y: 0 };
    case "ellipse":
      return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
    default:
      return { x: s.x, y: s.y };
  }
}

interface Frame {
  H: number;
  scale: number;
  W: number;
}

/** One shape on the canvas, drawn in the image's pixels. */
function ShapeNode({
  shape: s,
  frame: { W, H, scale },
  draggable,
  hidden,
  onSelect,
  onChange,
  onEdit,
  register,
}: {
  shape: Shape;
  frame: Frame;
  draggable: boolean;
  hidden: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, change: Change) => void;
  onEdit: (id: string, text: string) => void;
  register: (id: string, node: Konva.Node | null) => void;
}) {
  const ref = useCallback(
    (node: Konva.Node | null) => register(s.id, node),
    [register, s.id]
  );
  const select = useCallback(() => {
    if (draggable) {
      onSelect(s.id);
    }
  }, [draggable, onSelect, s.id]);
  const dragEnd = useCallback(
    (e: KonvaEvent) => {
      const origin = nodeOrigin(s);
      const dx = e.target.x() / W - origin.x;
      const dy = e.target.y() / H - origin.y;
      if (s.type === "arrow" || s.type === "pen") {
        // Lines keep their points; the node goes back to the origin.
        e.target.position({ x: 0, y: 0 });
      }
      onChange(s.id, (shape) => movedBy(shape, dx, dy));
    },
    [s, W, H, onChange]
  );
  const transformEnd = useCallback(
    (e: KonvaEvent) => {
      const node = e.target;
      const [sx, sy] = [node.scaleX(), node.scaleY()];
      node.scale({ x: 1, y: 1 });
      const [x, y] = [node.x() / W, node.y() / H];
      onChange(s.id, (shape) => resized(shape, x, y, sx, sy));
    },
    [s.id, W, H, onChange]
  );
  const edit = useCallback(() => {
    if (s.type === "text") {
      onEdit(s.id, s.text);
    }
  }, [s, onEdit]);

  const c = annotationColors[s.color];
  const common = {
    ref,
    draggable,
    onMouseDown: select,
    onTouchStart: select,
    onDragEnd: dragEnd,
    onTransformEnd: transformEnd,
  };
  const hit = HIT_PX / scale;
  switch (s.type) {
    case "arrow": {
      const sw = s.width * W;
      return (
        <Arrow
          {...common}
          {...SHADOW}
          fill={c}
          hitStrokeWidth={Math.max(sw, hit)}
          lineCap="round"
          pointerLength={sw * ARROW_HEAD}
          pointerWidth={sw * ARROW_HEAD}
          points={[s.x1 * W, s.y1 * H, s.x2 * W, s.y2 * H]}
          stroke={c}
          strokeWidth={sw}
        />
      );
    }
    case "rect":
      return (
        <Rect
          {...common}
          {...SHADOW}
          height={s.h * H}
          stroke={c}
          strokeScaleEnabled={false}
          strokeWidth={s.width * W}
          width={s.w * W}
          x={s.x * W}
          y={s.y * H}
        />
      );
    case "ellipse":
      return (
        <Ellipse
          {...common}
          {...SHADOW}
          radiusX={(s.w / 2) * W}
          radiusY={(s.h / 2) * H}
          stroke={c}
          strokeScaleEnabled={false}
          strokeWidth={s.width * W}
          x={(s.x + s.w / 2) * W}
          y={(s.y + s.h / 2) * H}
        />
      );
    case "highlight":
      return (
        <Rect
          {...common}
          fill={c}
          height={s.h * H}
          opacity={HIGHLIGHT_OPACITY}
          width={s.w * W}
          x={s.x * W}
          y={s.y * H}
        />
      );
    case "pen":
      return (
        <Line
          {...common}
          {...SHADOW}
          hitStrokeWidth={Math.max(s.width * W, hit)}
          lineCap="round"
          lineJoin="round"
          points={s.points.map((v, i) => v * (i % 2 === 0 ? W : H))}
          stroke={c}
          strokeWidth={s.width * W}
        />
      );
    case "text":
      return (
        <Text
          {...common}
          {...SHADOW}
          fill={c}
          fontFamily={ANNOTATION_FONT}
          fontSize={s.size * W}
          fontStyle="600"
          lineHeight={ANNOTATION_LINE_HEIGHT}
          onDblClick={edit}
          onDblTap={edit}
          text={s.text}
          visible={!hidden}
          x={s.x * W}
          y={s.y * H}
        />
      );
    default:
      return null;
  }
}

/** A draggable handle on one end of the selected arrow. */
function ArrowEnd({
  shape,
  end,
  frame: { W, H, scale },
  onChange,
}: {
  shape: Extract<Shape, { type: "arrow" }>;
  end: "start" | "end";
  frame: Frame;
  onChange: (id: string, change: Change) => void;
}) {
  const [kx, ky] =
    end === "start" ? (["x1", "y1"] as const) : (["x2", "y2"] as const);
  const dragEnd = useCallback(
    (e: KonvaEvent) => {
      const [x, y] = [e.target.x() / W, e.target.y() / H];
      onChange(shape.id, (s) => ({ ...s, [kx]: x, [ky]: y }));
    },
    [shape.id, kx, ky, W, H, onChange]
  );
  return (
    <Circle
      draggable
      fill="white"
      onDragEnd={dragEnd}
      radius={HIT_PX / 2 / scale}
      stroke={annotationColors.blue}
      strokeWidth={1.5 / scale}
      x={shape[kx] * W}
      y={shape[ky] * H}
    />
  );
}

/** The annotation editor: draws over `src` (never changed) and hands the shapes to `onSave`. */
export function AnnotationEditor({
  src,
  initial,
  onSave,
  onCancel,
}: {
  src: string;
  initial: Shape[];
  /** Rejects with a message to show; the shapes stay in the editor. */
  onSave: (annotation: Annotation) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useT();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const nodes = useRef(new Map<string, Konva.Node>());

  const [history, dispatch] = useReducer(historyReducer, {
    shapes: initial,
    past: [],
    future: [],
  });
  const { shapes } = history;
  const [draft, setDraft] = useState<Shape | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null
  );
  const [tool, setTool] = useState<Tool>("arrow");
  const [color, setColor] = useState<AnnotationColor>("red");
  const [width, setWidth] = useState(WIDTHS[1].width);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setImage(img);
    img.src = src;
  }, [src]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setBox({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Shapes are kept in fractions; the stage draws in the image's own pixels, scaled to fit.
  const W = image?.naturalWidth ?? 1;
  const H = image?.naturalHeight ?? 1;
  const scale = image ? Math.min(box.w / W, box.h / H) : 0;
  const frame = { W, H, scale };

  const update = useCallback(
    (id: string, change: Change) => dispatch({ type: "update", id, change }),
    []
  );
  const remove = useCallback((id: string) => {
    dispatch({ type: "remove", id });
    setSelectedId(null);
  }, []);
  const undo = useCallback(() => {
    dispatch({ type: "undo" });
    setSelectedId(null);
  }, []);
  const redo = useCallback(() => {
    dispatch({ type: "redo" });
    setSelectedId(null);
  }, []);
  const register = useCallback((id: string, node: Konva.Node | null) => {
    if (node) {
      nodes.current.set(id, node);
    } else {
      nodes.current.delete(id);
    }
  }, []);
  const startEditing = useCallback(
    (id: string, text: string) => setEditing({ id, text }),
    []
  );

  const selected = shapes.find((s) => s.id === selectedId) ?? null;

  // The transformer resizes boxes and text; arrows get their own end handles.
  useEffect(() => {
    const node =
      selected && RESIZABLE.has(selected.type)
        ? nodes.current.get(selected.id)
        : undefined;
    transformerRef.current?.nodes(node ? [node] : []);
  }, [selected]);

  // The listener is added once and reads the latest state through this ref.
  const keys = useRef({ selectedId, editing: Boolean(editing) });
  useEffect(() => {
    keys.current = { selectedId, editing: Boolean(editing) };
  }, [selectedId, editing]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (k.editing) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        k.selectedId
      ) {
        e.preventDefault();
        remove(k.selectedId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, remove]);

  const pointer = useCallback(() => {
    const p = stageRef.current?.getRelativePointerPosition();
    return p ? { x: p.x / W, y: p.y / H } : null;
  }, [W, H]);

  const onDown = useCallback(
    (e: KonvaEvent) => {
      if (editing) {
        return;
      }
      if (tool === "select") {
        // A press on the image itself, not on a shape, clears the selection.
        if (e.target === e.target.getStage() || e.target.name() === "image") {
          setSelectedId(null);
        }
        return;
      }
      const p = pointer();
      if (!p) {
        return;
      }
      const id = crypto.randomUUID();
      const box0 = { id, x: p.x, y: p.y, w: 0, h: 0, color };
      switch (tool) {
        case "arrow":
          setDraft({
            type: "arrow",
            id,
            x1: p.x,
            y1: p.y,
            x2: p.x,
            y2: p.y,
            color,
            width,
          });
          break;
        case "pen":
          setDraft({ type: "pen", id, points: [p.x, p.y], color, width });
          break;
        case "highlight":
          setDraft({ type: "highlight", ...box0 });
          break;
        case "text":
          // The text box takes focus during this press; without this the browser then moves focus to where
          // the press landed, the box blurs empty and the text is dropped.
          e.evt.preventDefault();
          dispatch({
            type: "add",
            shape: {
              type: "text",
              id,
              x: p.x,
              y: p.y,
              text: "",
              color,
              size: width * TEXT_SCALE,
            },
          });
          setSelectedId(id);
          setEditing({ id, text: "" });
          setTool("select");
          break;
        default:
          setDraft({ type: tool, ...box0, width });
      }
    },
    [editing, tool, pointer, color, width]
  );

  const onMove = useCallback(() => {
    const p = draft && pointer();
    if (!(draft && p)) {
      return;
    }
    switch (draft.type) {
      case "arrow":
        setDraft({ ...draft, x2: p.x, y2: p.y });
        break;
      case "pen": {
        const [lx, ly] = draft.points.slice(-2);
        // Points closer than ~2 screen pixels add nothing but size.
        const far = Math.hypot((p.x - lx) * W, (p.y - ly) * H) * scale > 2;
        if (far && draft.points.length < MAX_PEN_POINTS) {
          setDraft({ ...draft, points: [...draft.points, p.x, p.y] });
        }
        break;
      }
      case "text":
        break;
      default:
        setDraft({ ...draft, w: p.x - draft.x, h: p.y - draft.y });
    }
  }, [draft, pointer, W, H, scale]);

  const onUp = useCallback(() => {
    if (draft && !isTooSmall(draft)) {
      dispatch({ type: "add", shape: normalized(draft) });
      setSelectedId(draft.id);
    }
    setDraft(null);
  }, [draft]);

  const finishEditing = useCallback(() => {
    if (!editing) {
      return;
    }
    const text = editing.text.trimEnd();
    setEditing(null);
    if (text) {
      update(editing.id, (s) => (s.type === "text" ? { ...s, text } : s));
    } else {
      remove(editing.id);
    }
  }, [editing, update, remove]);
  const typeText = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setEditing((cur) => (cur ? { ...cur, text } : cur));
  }, []);
  const textKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Escape") {
        // Escape here only finishes the text; the dialog would close on it otherwise.
        e.stopPropagation();
        e.currentTarget.blur();
      }
    },
    []
  );

  // Toolbar buttons carry their value in a data attribute, so one handler serves each row.
  const pickTool = useCallback((e: MouseEvent<HTMLButtonElement>) => {
    setTool(e.currentTarget.dataset.tool as Tool);
  }, []);
  const pickColor = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      const c = e.currentTarget.dataset.color as AnnotationColor;
      setColor(c);
      if (selectedId) {
        update(selectedId, (s) => ({ ...s, color: c }));
      }
    },
    [selectedId, update]
  );
  const pickWidth = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      const w = Number(e.currentTarget.dataset.width);
      setWidth(w);
      if (selectedId) {
        update(selectedId, (s) => {
          if (s.type === "text") {
            return { ...s, size: w * TEXT_SCALE };
          }
          return s.type === "highlight" ? s : { ...s, width: w };
        });
      }
    },
    [selectedId, update]
  );
  const removeSelected = useCallback(() => {
    if (selectedId) {
      remove(selectedId);
    }
  }, [selectedId, remove]);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave({ v: 1, shapes });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }, [onSave, shapes]);

  const draggable = tool === "select";
  const editedText = shapes.find(
    (s) => s.id === editing?.id && s.type === "text"
  );
  const stageW = W * scale;
  const stageH = H * scale;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1">
        {TOOLS.map(({ tool: value, label, Icon }) => (
          <Button
            aria-label={t(label)}
            aria-pressed={tool === value}
            data-tool={value}
            key={value}
            onClick={pickTool}
            size="icon-sm"
            title={t(label)}
            variant={tool === value ? "secondary" : "ghost"}
          >
            <Icon />
          </Button>
        ))}
        <span className="bg-border mx-1 h-5 w-px" />
        {COLORS.map((c) => (
          <button
            aria-label={t(c)}
            aria-pressed={color === c}
            className={cn(
              "ring-foreground/20 size-5 rounded-full ring-1",
              SWATCHES[c],
              color === c &&
                "ring-foreground ring-offset-popover ring-2 ring-offset-2"
            )}
            data-color={c}
            key={c}
            onClick={pickColor}
            type="button"
          />
        ))}
        <span className="bg-border mx-1 h-5 w-px" />
        {WIDTHS.map((w) => (
          <Button
            aria-pressed={width === w.width}
            data-width={w.width}
            key={w.label}
            onClick={pickWidth}
            size="icon-sm"
            variant={width === w.width ? "secondary" : "ghost"}
          >
            {w.label}
          </Button>
        ))}
        <span className="bg-border mx-1 h-5 w-px" />
        <Button
          aria-label={t("Undo")}
          disabled={history.past.length === 0}
          onClick={undo}
          size="icon-sm"
          title={t("Undo")}
          variant="ghost"
        >
          <Undo2 />
        </Button>
        <Button
          aria-label={t("Redo")}
          disabled={history.future.length === 0}
          onClick={redo}
          size="icon-sm"
          title={t("Redo")}
          variant="ghost"
        >
          <Redo2 />
        </Button>
        <Button
          aria-label={t("Delete")}
          disabled={!selected}
          onClick={removeSelected}
          size="icon-sm"
          title={t("Delete")}
          variant="ghost"
        >
          <Trash2 />
        </Button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center"
        ref={boxRef}
      >
        {image && scale > 0 ? (
          <div className="relative" style={{ width: stageW, height: stageH }}>
            <Stage
              className={cn(tool !== "select" && "cursor-crosshair")}
              height={stageH}
              onMouseDown={onDown}
              onMouseMove={onMove}
              onMouseUp={onUp}
              onTouchEnd={onUp}
              onTouchMove={onMove}
              onTouchStart={onDown}
              ref={stageRef}
              scaleX={scale}
              scaleY={scale}
              width={stageW}
            >
              <Layer>
                <KonvaImage height={H} image={image} name="image" width={W} />
                {(draft ? [...shapes, draft] : shapes).map((s) => (
                  <ShapeNode
                    draggable={draggable}
                    frame={frame}
                    hidden={editing?.id === s.id}
                    key={s.id}
                    onChange={update}
                    onEdit={startEditing}
                    onSelect={setSelectedId}
                    register={register}
                    shape={s}
                  />
                ))}
                {selected?.type === "arrow" && draggable ? (
                  <>
                    <ArrowEnd
                      end="start"
                      frame={frame}
                      onChange={update}
                      shape={selected}
                    />
                    <ArrowEnd
                      end="end"
                      frame={frame}
                      onChange={update}
                      shape={selected}
                    />
                  </>
                ) : null}
                <Transformer
                  flipEnabled={false}
                  ignoreStroke
                  keepRatio={selected?.type === "text"}
                  ref={transformerRef}
                  rotateEnabled={false}
                />
              </Layer>
            </Stage>
            {editing && editedText?.type === "text" ? (
              <textarea
                // The text being typed sits where it will be drawn, in the same font.
                autoFocus
                className="outline-foreground/40 absolute resize-none overflow-hidden bg-transparent p-0 font-semibold outline-1 outline-dashed"
                onBlur={finishEditing}
                onChange={typeText}
                onKeyDown={textKeyDown}
                placeholder={t("Text")}
                rows={Math.max(1, editing.text.split("\n").length)}
                style={{
                  left: editedText.x * stageW,
                  top: editedText.y * stageH,
                  color: annotationColors[editedText.color],
                  fontFamily: ANNOTATION_FONT,
                  fontSize: editedText.size * stageW,
                  lineHeight: ANNOTATION_LINE_HEIGHT,
                  minWidth: "8ch",
                }}
                value={editing.text}
              />
            ) : null}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t("Loading…")}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2">
        {error ? (
          <p className="text-destructive mr-auto text-sm">{error}</p>
        ) : null}
        <Button onClick={onCancel} variant="ghost">
          {t("Cancel")}
        </Button>
        <Button disabled={saving} onClick={save}>
          {t("Save")}
        </Button>
      </div>
    </div>
  );
}
