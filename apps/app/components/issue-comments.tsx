"use client";

import { useRouter } from "next/navigation";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Comment } from "@/lib/api-types";
import { useLocale, useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** An issue's comments, oldest first, and a form to add one. */
export function IssueComments({ url }: { url: string }) {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const { data, error, mutate } = useApi<Comment[]>(url);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [body, setBody] = useState("");
  // Bumped after a send to remount the editor empty.
  const [editorKey, setEditorKey] = useState(0);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!body.trim()) {
        setFormError(t("Comment is required"));
        return;
      }
      setPending(true);
      setFormError(null);

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      }).catch(() => null);
      setPending(false);

      if (res?.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res?.ok) {
        setFormError(t("Could not add comment"));
        return;
      }
      setBody("");
      setEditorKey((k) => k + 1);
      void mutate();
    },
    [body, mutate, router, t, url]
  );

  // Comments load after the page, so the browser cannot scroll to a `#comment-<id>` link by itself.
  const loaded = data !== undefined;
  useEffect(() => {
    if (loaded && location.hash) {
      document
        .querySelector(`#${CSS.escape(location.hash.slice(1))}`)
        ?.scrollIntoView();
    }
  }, [loaded]);

  let list: ReactNode;
  if (error) {
    list = <PageStatus>{t("Could not load comments.")}</PageStatus>;
  } else if (!data) {
    list = <PageStatus>{t("Loading…")}</PageStatus>;
  } else if (data.length === 0) {
    list = <PageStatus>{t("No comments yet.")}</PageStatus>;
  } else {
    list = (
      <ul className="flex flex-col gap-3">
        {data.map((comment) => (
          <li
            className="scroll-mt-4 rounded-lg border px-4 py-3 text-sm"
            id={`comment-${comment.id}`}
            key={comment.id}
          >
            <div className="text-muted-foreground mb-1 flex items-center gap-2">
              <span className="text-foreground font-medium">
                {comment.userName}
              </span>
              <time dateTime={comment.createdAt}>
                {new Date(comment.createdAt).toLocaleString(locale)}
              </time>
            </div>
            <MarkdownEditor editable={false} markdown={comment.body} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t("Comments")}</h2>
      {list}
      <form className="flex flex-col gap-2" onSubmit={onSubmit}>
        <div className="border-input min-h-20 rounded-md border px-3 py-2 text-sm">
          <MarkdownEditor key={editorKey} onChange={setBody} sideMenu={false} />
        </div>
        {formError ? (
          <p className="text-destructive text-sm">{formError}</p>
        ) : null}
        <Button className="self-end" disabled={pending} type="submit">
          {pending ? t("Sending…") : t("Comment")}
        </Button>
      </form>
    </section>
  );
}
