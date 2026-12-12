"use client";

import { use, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IssueComments } from "@/components/issue-comments";
import { MarkdownEditor } from "@/components/markdown-editor";
import { PageStatus } from "@/components/page-status";
import type { Issue, Status } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

/** Issue page. Title, status and description are edited in place and saved on blur / change. */
export function IssueView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string; issueId: string }>;
}) {
  const { workspaceId, teamId, issueId } = use(params);
  const router = useRouter();
  const issueUrl = `/api/workspace/${workspaceId}/team/${teamId}/issue/${issueId}`;
  const { data, error, notFound, mutate } = useApi<Issue>(issueUrl);
  const { data: statuses } = useApi<Status[]>(`/api/workspace/${workspaceId}/team/${teamId}/status`);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Latest editor Markdown; null until the description is touched, so an untouched one is never rewritten.
  const description = useRef<string | null>(null);

  if (notFound) return <PageStatus>Issue not found.</PageStatus>;
  if (error) return <PageStatus>Could not load the issue.</PageStatus>;
  if (!data) return <PageStatus>Loading…</PageStatus>;
  const issue = data;

  // PATCH replaces title, description and status together, so send the current issue with the change.
  async function save(change: Partial<Pick<Issue, "title" | "description" | "statusId">>) {
    setSaveError(null);
    const next = { title: issue.title, description: issue.description ?? "", statusId: issue.statusId, ...change };
    const res = await fetch(issueUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    }).catch(() => null);
    if (res?.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res?.ok) {
      setSaveError(res?.status === 422 ? "Unknown status" : "Could not save issue");
      return;
    }
    void mutate();
  }

  return (
    <div className="flex flex-col gap-2">
      <Link href={`/${workspaceId}/${teamId}`} className="text-sm text-muted-foreground underline">
        Back to team
      </Link>
      <input
        aria-label="Title"
        defaultValue={issue.title}
        onBlur={(e) => {
          const title = e.currentTarget.value.trim();
          if (!title) e.currentTarget.value = issue.title;
          else if (title !== issue.title) void save({ title });
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="-mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      />
      {statuses && (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Status
          <select
            value={issue.statusId ?? ""}
            onChange={(e) => void save({ statusId: e.target.value || null })}
            className="h-8 rounded-md border border-input bg-transparent px-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">No status</option>
            {statuses.map((status) => (
              <option key={status.id} value={status.id}>
                {status.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {/* shortcut: saves on blur only, so closing the tab mid-edit loses the change; add debounced autosave if that bites */}
      <div
        className="-mx-1 min-h-24 rounded-md py-2 text-sm"
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget)) return;
          const markdown = description.current;
          if (markdown !== null && markdown !== (issue.description ?? "")) void save({ description: markdown });
        }}
      >
        <MarkdownEditor
          markdown={issue.description ?? ""}
          onChange={(markdown) => {
            description.current = markdown;
          }}
        />
      </div>
      {saveError && <p className="text-sm text-destructive">{saveError}</p>}
      <div className="mt-6">
        <IssueComments url={`${issueUrl}/comment`} />
      </div>
    </div>
  );
}
