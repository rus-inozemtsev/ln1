import type { AnnotationModel } from "@/modules/annotation/model";

/** An image's drawing, as `AnnotationModel` in apps/api validates it. Positions are fractions of the image's width (x) and height (y); sizes are fractions of its width. */
export type Annotation = (typeof AnnotationModel)["data"]["static"];
export type Shape = Annotation["shapes"][number];
export type AnnotationColor = Shape["color"];

/** Tailwind palette values; the canvas cannot read CSS variables. */
export const annotationColors: Record<AnnotationColor, string> = {
  red: "#ef4444", // red-500
  amber: "#fbbf24", // amber-400
  emerald: "#10b981", // emerald-500
  blue: "#3b82f6", // blue-500
  black: "#0a0a0a", // neutral-950
  white: "#ffffff", // white
};

/** Highlights are see-through so the image shows under them. */
export const HIGHLIGHT_OPACITY = 0.35;

export const ANNOTATION_FONT = "Inter, ui-sans-serif, sans-serif";
export const ANNOTATION_LINE_HEIGHT = 1.2;

/** Arrowhead length and width, in stroke widths. */
export const ARROW_HEAD = 4;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/** The organization, upload and annotation of an image URL (`/api/organization/<ws>/file/<id>#annotation=<id>`); null for images that are not this app's uploads. */
export function parseImageUrl(url: string) {
  const [path, hash = ""] = url.split("#");
  const [empty, api, ws, organizationId, file, fileId, ...rest] =
    path.split("/");
  const annotationId = hash.startsWith("annotation=")
    ? hash.slice("annotation=".length)
    : null;
  const ok =
    empty === "" &&
    api === "api" &&
    ws === "organization" &&
    organizationId &&
    file === "file" &&
    UUID_RE.test(fileId ?? "") &&
    rest.length === 0 &&
    (annotationId === null || UUID_RE.test(annotationId));
  return ok ? { organizationId, fileId, annotationId } : null;
}
