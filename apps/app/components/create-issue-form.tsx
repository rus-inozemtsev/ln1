"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { use, useCallback, useId, useState } from "react";
import { MarkdownEditor } from "@/components/markdown-editor";
import { MemberPicker } from "@/components/member-picker";
import { PageHeader } from "@/components/page-header";
import { ProjectSelect } from "@/components/project-select";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Issue, Status } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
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
  const t = useT();
  const [description, setDescription] = useState("");
  // undefined until picked: the API then assigns the creator, so show the signed-in user.
  const [assigneeId, setAssigneeId] = useState<string | null | undefined>(
    undefined
  );
  const [projectId, setProjectId] = useState<string | null>(null);
  // `?status=` comes from a board column's or status group's "+".
  const [statusId, setStatusId] = useState<string | null>(
    useSearchParams().get("status")
  );
  const { data: statuses } = useApi<Status[]>(
    `/api/workspace/${workspaceId}/team/${teamId}/status`
  );
  const { data: session } = useApi<{ user: { id: string } } | null>(
    "/api/auth/get-session"
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const teamUrl = `/${workspaceId}/${teamId}`;
  const projectSelectId = useId();

  const onStatusChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => setStatusId(e.target.value || null),
    []
  );

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const title = String(
        new FormData(e.currentTarget).get("title") ?? ""
      ).trim();
      if (!title) {
        setError(t("Title is required"));
        return;
      }
      setPending(true);
      setError(null);

      let res: Response;
      try {
        res = await fetch(
          `/api/workspace/${workspaceId}/team/${teamId}/issue`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description,
              assigneeId,
              projectId,
              statusId,
            }),
          }
        );
      } catch {
        setError(t("Could not create issue"));
        setPending(false);
        return;
      }

      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res.ok) {
        setError(
          res.status === 404 ? t("Team not found") : t("Could not create issue")
        );
        setPending(false);
        return;
      }
      const issue: Issue = await res.json();
      router.push(`${teamUrl}/${issue.id}`);
    },
    [
      assigneeId,
      description,
      projectId,
      router,
      statusId,
      t,
      teamId,
      teamUrl,
      workspaceId,
    ]
  );

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <PageHeader
        crumbs={[
          { title: t("Issues"), href: teamUrl },
          { title: t("New issue") },
        ]}
      />
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <input autoFocus className={inputClass} name="title" required />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Status")}
        <select
          className={inputClass}
          onChange={onStatusChange}
          value={statusId ?? ""}
        >
          <option value="">{t("No status")}</option>
          {statuses?.map((status) => (
            <option key={status.id} value={status.id}>
              {status.title}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        {t("Assignee")}
        <MemberPicker
          label={t("Assignee")}
          onChange={setAssigneeId}
          placeholder={t("Unassigned")}
          value={
            assigneeId === undefined ? (session?.user.id ?? null) : assigneeId
          }
          workspaceId={workspaceId}
        />
      </div>
      <label
        className="flex flex-col gap-1.5 text-sm"
        htmlFor={projectSelectId}
      >
        {t("Project")}
        <ProjectSelect
          className={inputClass}
          id={projectSelectId}
          onChange={setProjectId}
          teamId={teamId}
          value={projectId}
          workspaceId={workspaceId}
        />
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        {t("Description (optional)")}
        <div className="border-input min-h-40 rounded-md border px-3 py-2">
          <MarkdownEditor onChange={setDescription} />
        </div>
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Link className={buttonVariants({ variant: "outline" })} href={teamUrl}>
          {t("Cancel")}
        </Link>
        <Button disabled={pending} type="submit">
          {pending ? t("Creating…") : t("Create")}
        </Button>
      </div>
    </form>
  );
}
