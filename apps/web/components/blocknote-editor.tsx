"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import { ApiError } from "@/lib/api-error";
import { useIsMobile } from "@/hooks/use-mobile";

/** BlockNote editor over a Markdown string. Client-only: load it through `MarkdownEditor`. */
export function BlockNoteEditor({
  markdown = "",
  onChange,
  editable = true,
  sideMenu = true,
}: {
  markdown?: string;
  onChange?: (markdown: string) => void;
  editable?: boolean;
  /** The +/drag handles left of each block; off where they would stick out of a boxed field. */
  sideMenu?: boolean;
}) {
  const isMobile = useIsMobile();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  // Pasted or dropped images go to the workspace's file storage; the Markdown keeps only the link.
  const editor = useCreateBlockNote({
    uploadFile: async (file) => {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/workspace/${workspaceId}/file`, { method: "POST", body });
      if (!res.ok) throw new ApiError(res.status, (await res.text().catch(() => "")) || res.statusText);
      return ((await res.json()) as { url: string }).url;
    },
  });

  // Content is loaded once; remount (change `key`) to reset it.
  useEffect(() => {
    if (markdown) editor.replaceBlocks(editor.document, editor.tryParseMarkdownToBlocks(markdown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      // No room in the margin on phones.
      sideMenu={sideMenu && !isMobile}
      // Text aligns with the surrounding content; the side menu hangs into the left margin. `!` beats BlockNote's unlayered CSS.
      className="[&_.bn-editor]:px-0!"
      onChange={() => onChange?.(editor.blocksToMarkdownLossy(editor.document))}
    />
  );
}
