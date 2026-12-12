"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Comment } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

const textareaClass =
  "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** An issue's comments, oldest first, and a form to add one. */
export function IssueComments({ url }: { url: string }) {
  const router = useRouter();
  const { data, error, mutate } = useApi<Comment[]>(url);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = String(new FormData(form).get("body") ?? "").trim();
    if (!body) {
      setFormError("Comment is required");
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
      setFormError("Could not add comment");
      return;
    }
    form.reset();
    void mutate();
  }

  let list;
  if (error) list = <PageStatus>Could not load comments.</PageStatus>;
  else if (!data) list = <PageStatus>Loading…</PageStatus>;
  else if (data.length === 0) list = <PageStatus>No comments yet.</PageStatus>;
  else
    list = (
      <ul className="flex flex-col gap-3">
        {data.map((comment) => (
          <li key={comment.id} className="rounded-lg border px-4 py-3 text-sm">
            <div className="mb-1 flex items-center gap-2 text-muted-foreground">
              <span className="font-medium text-foreground">{comment.userName}</span>
              <time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time>
            </div>
            <p className="whitespace-pre-wrap">{comment.body}</p>
          </li>
        ))}
      </ul>
    );

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Comments</h2>
      {list}
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <label htmlFor="comment-body" className="sr-only">
          Comment
        </label>
        <textarea
          id="comment-body"
          name="body"
          rows={3}
          required
          placeholder="Leave a comment…"
          className={textareaClass}
        />
        {formError && <p className="text-sm text-destructive">{formError}</p>}
        <Button type="submit" disabled={pending} className="self-end">
          {pending ? "Sending…" : "Comment"}
        </Button>
      </form>
    </section>
  );
}
