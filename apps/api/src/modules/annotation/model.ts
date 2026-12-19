import { t } from "elysia";

// Positions are fractions of the image's width (x) and height (y); sizes are fractions of its width.
const n = t.Number();
const color = t.Union([
  t.Literal("red"),
  t.Literal("amber"),
  t.Literal("emerald"),
  t.Literal("blue"),
  t.Literal("black"),
  t.Literal("white"),
]);
// `id` is the client's key for the shape.
const id = t.String({ maxLength: 64 });
const box = { id, x: n, y: n, w: n, h: n, color };

const shape = t.Union([
  t.Object({
    type: t.Literal("arrow"),
    id,
    x1: n,
    y1: n,
    x2: n,
    y2: n,
    color,
    width: n,
  }),
  t.Object({ type: t.Literal("rect"), ...box, width: n }),
  t.Object({ type: t.Literal("ellipse"), ...box, width: n }),
  t.Object({ type: t.Literal("highlight"), ...box }),
  t.Object({
    type: t.Literal("pen"),
    id,
    points: t.Array(n, { maxItems: 4000 }),
    color,
    width: n,
  }),
  t.Object({
    type: t.Literal("text"),
    id,
    x: n,
    y: n,
    text: t.String({ maxLength: 1000 }),
    color,
    size: n,
  }),
]);

const data = t.Object({
  v: t.Literal(1),
  shapes: t.Array(shape, { maxItems: 500 }),
});

export const AnnotationModel = {
  data,
  createBody: t.Object({ fileId: t.String(), data }),
  updateBody: t.Object({ data }),
} as const;
