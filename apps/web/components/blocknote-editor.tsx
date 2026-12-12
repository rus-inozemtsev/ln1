"use client";

import { useEffect } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";

/** BlockNote editor over a Markdown string. Client-only: load it through `MarkdownEditor`. */
export function BlockNoteEditor({
  markdown = "",
  onChange,
  editable = true,
}: {
  markdown?: string;
  onChange?: (markdown: string) => void;
  editable?: boolean;
}) {
  const editor = useCreateBlockNote();

  // Content is loaded once; remount (change `key`) to reset it.
  useEffect(() => {
    if (markdown) editor.replaceBlocks(editor.document, editor.tryParseMarkdownToBlocks(markdown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      onChange={() => onChange?.(editor.blocksToMarkdownLossy(editor.document))}
    />
  );
}
