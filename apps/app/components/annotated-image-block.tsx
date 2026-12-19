"use client";

import { createImageBlockConfig, imageParse } from "@blocknote/core";
import type { ReactCustomBlockRenderProps } from "@blocknote/react";
import {
  createReactBlockSpec,
  ImagePreview,
  ImageToExternalHTML,
  ResizableFileBlockWrapper,
} from "@blocknote/react";
import { ImageIcon, PenLine } from "lucide-react";
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { useCallback, useState } from "react";
import { AnnotationOverlay } from "@/components/annotation-overlay";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Annotation } from "@/lib/annotation";
import { parseImageUrl } from "@/lib/annotation";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

// Konva is loaded only when an editor opens; the document draws annotations as SVG.
const AnnotationEditor = dynamic(
  () =>
    import("@/components/annotation-editor").then((m) => m.AnnotationEditor),
  { ssr: false }
);

type Props = ReactCustomBlockRenderProps<typeof createImageBlockConfig>;

/** An image with its annotation drawn over it and, where the document is editable, an Annotate button. */
function AnnotatedImage(props: Props) {
  const t = useT();
  const send = useSend();
  const [open, setOpen] = useState(false);
  const openEditor = useCallback(() => setOpen(true), []);
  const closeEditor = useCallback(() => setOpen(false), []);
  // Escape closes without saving; a click outside does nothing, so a stray one keeps the drawing.
  const changeOpen = useCallback<
    NonNullable<ComponentProps<typeof Dialog>["onOpenChange"]>
  >((next, details) => {
    if (!next && details.reason === "escape-key") {
      setOpen(false);
    }
  }, []);
  const { block, editor } = props;
  const { url } = block.props;
  const upload = parseImageUrl(url);
  const annotation = useApi(
    upload?.annotationId
      ? api
          .organization({ organizationId: upload.organizationId })
          .annotation({ id: upload.annotationId })
      : null
  );
  // The API stores `data` as JSON it validated on write.
  const shapes =
    (annotation.data?.data as Annotation | undefined)?.shapes ?? [];

  const { mutate } = annotation;
  const save = useCallback(
    async (data: Annotation) => {
      if (!upload) {
        return;
      }
      const route = api.organization({
        organizationId: upload.organizationId,
      }).annotation;
      const res = upload.annotationId
        ? await send(route({ id: upload.annotationId }).put({ data }))
        : await send(route.post({ fileId: upload.fileId, data }));
      if (!res?.response.ok) {
        const value = res?.error?.value;
        throw new ApiError(
          res?.status ?? 0,
          (typeof value === "string" && value) || t("Could not save")
        );
      }
      if (upload.annotationId) {
        await mutate((current) => current && { ...current, data }, {
          revalidate: false,
        });
      } else {
        const { id } = res.data as { id: string };
        editor.updateBlock(block, {
          props: { url: `${url.split("#")[0]}#annotation=${id}` },
        });
      }
      setOpen(false);
    },
    [upload, send, t, mutate, editor, block, url]
  );

  return (
    <div className="group/annotated relative [&>img]:block">
      <ImagePreview {...props} />
      {shapes.length > 0 ? <AnnotationOverlay shapes={shapes} /> : null}
      {upload && editor.isEditable ? (
        <Button
          className="absolute top-2 right-2 opacity-0 shadow-sm group-hover/annotated:opacity-100 focus-visible:opacity-100"
          contentEditable={false}
          onClick={openEditor}
          size="sm"
          variant="secondary"
        >
          <PenLine data-icon="inline-start" />
          {t("Annotate")}
        </Button>
      ) : null}
      <Dialog onOpenChange={changeOpen} open={open}>
        <DialogContent
          className="flex h-[calc(100dvh-2rem)] flex-col sm:max-w-[calc(100vw-2rem)]"
          showCloseButton={false}
        >
          <DialogTitle className="sr-only">{t("Annotate")}</DialogTitle>
          {open ? (
            <AnnotationEditor
              initial={shapes}
              onCancel={closeEditor}
              onSave={save}
              src={url.split("#")[0]}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** BlockNote's image block, with every image rendered through `AnnotatedImage`. Markdown stays a plain image link. */
export const AnnotatedImageBlock = createReactBlockSpec(
  createImageBlockConfig,
  (config) => ({
    meta: { fileBlockAccept: ["image/*"] },
    render: (props) => (
      <ResizableFileBlockWrapper
        // Its props are typed for the `file` block only; BlockNote's own image block casts the same way.
        {...(props as unknown as ComponentProps<
          typeof ResizableFileBlockWrapper
        >)}
        buttonIcon={<ImageIcon size={24} />}
      >
        <AnnotatedImage {...props} />
      </ResizableFileBlockWrapper>
    ),
    parse: imageParse(config),
    toExternalHTML: ImageToExternalHTML,
    runsBefore: ["file"],
  })
);
