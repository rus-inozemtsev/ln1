"use client";

import { use, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MemberPicker } from "@/components/member-picker";
import { MarkdownEditor } from "@/components/markdown-editor";
import { ProjectSelect } from "@/components/project-select";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Issue } from "@/lib/api-types";
import { useApi } from "@/lib/use-api";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Create issue form. On success it navigates to the new issue. */
export function CreateIssueForm({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const router = useRouter();
  const [description, setDescription] = useState("");
  // undefined until picked: the API then assigns the creator, so show the signed-in user.
  const [assigneeId, setAssigneeId] = useState<string | null | undefined>(undefined);
  const [projectId, setProjectId] = useState<string | null>(null);
  const { data: session } = useApi<{ user: { id: string } } | null>("/api/auth/get-session");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const teamUrl = `/${workspaceId}/${teamId}`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
    if (!title) {
      setError("Title is required");
      return;
    }
    setPending(true);
    setError(null);

    let res: Response;
    try {
      res = await fetch(`/api/workspace/${workspaceId}/team/${teamId}/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, assigneeId, projectId }),
      });
    } catch {
      setError("Could not create issue");
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res.ok) {
      setError(res.status === 404 ? "Team not found" : "Could not create issue");
      setPending(false);
      return;
    }
    const issue: Issue = await res.json();
    router.push(`${teamUrl}/${issue.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Link href={teamUrl} className="text-sm text-muted-foreground underline">
          Back to team
        </Link>
        <h1 className="text-2xl font-semibold">Create issue</h1>
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        Title
        <input name="title" required autoFocus className={inputClass} />
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        Assignee
        <MemberPicker
          label="Assignee"
          placeholder="Unassigned"
          workspaceId={workspaceId}
          value={assigneeId === undefined ? (session?.user.id ?? null) : assigneeId}
          onChange={setAssigneeId}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        Project
        <ProjectSelect
          workspaceId={workspaceId}
          teamId={teamId}
          value={projectId}
          onChange={setProjectId}
          className={inputClass}
        />
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        Description (optional)
        <div className="min-h-40 rounded-md border border-input px-3 py-2">
          <MarkdownEditor onChange={setDescription} />
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Link href={teamUrl} className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create"}
        </Button>
      </div>
    </form>
  );
}
