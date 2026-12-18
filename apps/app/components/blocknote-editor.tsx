"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { en, ru } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import { AnnotatedImageBlock } from "@/components/annotated-image-block";
import { ApiError } from "@/lib/api-error";
import { useLocale } from "@/lib/i18n";

// Images get an annotation layer and an Annotate button; everything else is BlockNote's own.
const schema = BlockNoteSchema.create({
  blockSpecs: { ...defaultBlockSpecs, image: AnnotatedImageBlock() },
});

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
  const { organizationId } = useParams<{ organizationId: string }>();
  const locale = useLocale();
  // Pasted or dropped images go to the organization's file storage; the Markdown keeps only the link.
  const editor = useCreateBlockNote({
    schema,
    dictionary: locale === "ru" ? ru : en,
    uploadFile: async (file) => {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/organization/${organizationId}/file`, {
        method: "POST",
        body,
      });
      if (!res.ok) {
        throw new ApiError(
          res.status,
          (await res.text().catch(() => "")) || res.statusText
        );
      }
      return ((await res.json()) as { url: string }).url;
    },
  });

  // Content is loaded once; remount (change `key`) to reset it.
  const [initialMarkdown] = useState(markdown);
  useEffect(() => {
    if (initialMarkdown) {
      editor.replaceBlocks(
        editor.document,
        editor.tryParseMarkdownToBlocks(initialMarkdown)
      );
    }
  }, [editor, initialMarkdown]);
  const handleChange = useCallback(
    () => onChange?.(editor.blocksToMarkdownLossy(editor.document)),
    [editor, onChange]
  );

  return (
    <BlockNoteView
      // Text aligns with the surrounding content; the side menu hangs into the left margin. `!` beats BlockNote's unlayered CSS.
      className="[&_.bn-editor]:px-0!"
      editable={editable}
      editor={editor}
      onChange={handleChange}
      sideMenu={sideMenu}
    />
  );
}
