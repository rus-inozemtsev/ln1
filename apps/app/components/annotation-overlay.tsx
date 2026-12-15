"use client";

import { useEffect, useRef, useState } from "react";
import type { Shape } from "@/lib/annotation";
import {
  ANNOTATION_FONT,
  ANNOTATION_LINE_HEIGHT,
  ARROW_HEAD,
  annotationColors,
  HIGHLIGHT_OPACITY,
} from "@/lib/annotation";

const SHADOW = "drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.45))";

/** The lines of `text`, each with its offset in it (a stable key). */
function textLines(text: string) {
  let start = 0;
  return text.split("\n").map((line) => {
    const part = { line, start };
    start += line.length + 1;
    return part;
  });
}

/** Draws the shapes over the image it is laid on (absolutely, filling the image's box), at its rendered size. */
export function AnnotationOverlay({ shapes }: { shapes: Shape[] }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { w, h } = size;

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
      ref={ref}
    >
      {w > 0 &&
        shapes.map((s) => {
          const color = annotationColors[s.color];
          const key = s.id;
          switch (s.type) {
            case "arrow": {
              const [x1, y1, x2, y2] = [s.x1 * w, s.y1 * h, s.x2 * w, s.y2 * h];
              const sw = s.width * w;
              const len = Math.hypot(x2 - x1, y2 - y1) || 1;
              const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
              const head = sw * ARROW_HEAD;
              const [bx, by] = [x2 - ux * head, y2 - uy * head];
              const [px, py] = [(-uy * head) / 2, (ux * head) / 2];
              return (
                <g key={key} style={{ filter: SHADOW }}>
                  <line
                    stroke={color}
                    strokeLinecap="round"
                    strokeWidth={sw}
                    x1={x1}
                    x2={bx}
                    y1={y1}
                    y2={by}
                  />
                  <polygon
                    fill={color}
                    points={`${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`}
                  />
                </g>
              );
            }
            case "rect":
              return (
                <rect
                  fill="none"
                  height={s.h * h}
                  key={key}
                  stroke={color}
                  strokeWidth={s.width * w}
                  style={{ filter: SHADOW }}
                  width={s.w * w}
                  x={s.x * w}
                  y={s.y * h}
                />
              );
            case "ellipse":
              return (
                <ellipse
                  cx={(s.x + s.w / 2) * w}
                  cy={(s.y + s.h / 2) * h}
                  fill="none"
                  key={key}
                  rx={(s.w / 2) * w}
                  ry={(s.h / 2) * h}
                  stroke={color}
                  strokeWidth={s.width * w}
                  style={{ filter: SHADOW }}
                />
              );
            case "highlight":
              return (
                <rect
                  fill={color}
                  height={s.h * h}
                  key={key}
                  opacity={HIGHLIGHT_OPACITY}
                  width={s.w * w}
                  x={s.x * w}
                  y={s.y * h}
                />
              );
            case "pen":
              return (
                <polyline
                  fill="none"
                  key={key}
                  points={s.points
                    .map((v, j) => (j % 2 === 0 ? v * w : v * h))
                    .join(" ")}
                  stroke={color}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={s.width * w}
                  style={{ filter: SHADOW }}
                />
              );
            case "text":
              return (
                <text
                  dominantBaseline="text-before-edge"
                  fill={color}
                  fontFamily={ANNOTATION_FONT}
                  fontSize={s.size * w}
                  fontWeight={600}
                  key={key}
                  style={{ filter: SHADOW }}
                  x={s.x * w}
                  y={s.y * h}
                >
                  {textLines(s.text).map(({ line, start }) => (
                    <tspan
                      dy={start === 0 ? 0 : `${ANNOTATION_LINE_HEIGHT}em`}
                      key={start}
                      x={s.x * w}
                    >
                      {line || " "}
                    </tspan>
                  ))}
                </text>
              );
            default:
              return null;
          }
        })}
    </svg>
  );
}
