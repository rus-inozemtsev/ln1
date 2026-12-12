"use client";

import dynamic from "next/dynamic";

/** Markdown editor (BlockNote), rendered on the client only. `editable={false}` renders Markdown read-only. */
export const MarkdownEditor = dynamic(
  () => import("@/components/blocknote-editor").then((m) => m.BlockNoteEditor),
  { ssr: false },
);
