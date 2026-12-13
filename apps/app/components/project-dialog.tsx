"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useCallback, useState } from "react";
import { MemberPicker } from "@/components/member-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Project, WorkspaceWithTeams } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * "Create project" modal, or "Edit project" modal when `project` is given: title, lead and teams.
 * On success it closes and calls `onSaved` with the saved project.
 */
export function ProjectDialog({
  workspaceId,
  project,
  onSaved,
}: {
  workspaceId: string;
  project?: Project;
  onSaved: (project: Project) => void;
}) {
  const router = useRouter();
  const t = useT();
  const { data: workspace } = useApi<WorkspaceWithTeams>(
    `/api/workspace/${workspaceId}`
  );
  const { data: session } = useApi<{ user: { id: string } } | null>(
    "/api/auth/get-session"
  );
  const [open, setOpen] = useState(false);
  // undefined until picked: a new project is then led by its creator, so show the signed-in user.
  const [leadId, setLeadId] = useState<string | null | undefined>(
    project?.leadId
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isEdit = project !== undefined;
  const failMessage = isEdit
    ? t("Could not save project")
    : t("Could not create project");

  let submitLabel: string;
  if (isEdit) {
    submitLabel = pending ? t("Saving…") : t("Save");
  } else {
    submitLabel = pending ? t("Creating…") : t("Create");
  }

  const onOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        setError(null);
        setPending(false);
        setLeadId(project?.leadId);
      }
    },
    [project?.leadId]
  );

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const title = String(form.get("title") ?? "").trim();
      const teamIds = form.getAll("teamId").map(String);
      if (!title) {
        return setError(t("Title is required"));
      }
      if (teamIds.length === 0) {
        return setError(t("Pick at least one team"));
      }
      setPending(true);
      setError(null);

      const base = `/api/workspace/${workspaceId}/project`;
      const res = await fetch(isEdit ? `${base}/${project.id}` : base, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        // An edit always sends the lead (PATCH replaces it); a new project omits an untouched one.
        body: JSON.stringify({
          title,
          teamIds,
          leadId: isEdit ? (leadId ?? null) : leadId,
        }),
      }).catch(() => null);
      if (res?.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res?.ok) {
        setError(
          res?.status === 422 ? (await res.text()) || failMessage : failMessage
        );
        setPending(false);
        return;
      }
      const saved: Project = await res.json();
      onOpenChange(false);
      onSaved(saved);
    },
    [
      failMessage,
      isEdit,
      leadId,
      onOpenChange,
      onSaved,
      project,
      router,
      t,
      workspaceId,
    ]
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger render={<Button size="sm" variant="ghost" />}>
        {isEdit ? <PencilIcon /> : <PlusIcon />}
        {isEdit ? t("Edit") : t("New project")}
      </DialogTrigger>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? t("Edit project") : t("Create project")}
            </DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Title")}
            <input
              autoFocus
              className={inputClass}
              defaultValue={project?.title}
              name="title"
              required
            />
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            {t("Lead")}
            <MemberPicker
              label={t("Lead")}
              onChange={setLeadId}
              placeholder={t("No lead")}
              value={leadId === undefined ? (session?.user.id ?? null) : leadId}
              workspaceId={workspaceId}
            />
          </div>
          <fieldset className="flex flex-col gap-1.5 text-sm">
            <legend className="mb-1.5">{t("Teams")}</legend>
            {workspace?.teams.map((team) => (
              <label className="flex items-center gap-2" key={team.id}>
                <input
                  defaultChecked={project?.teams.some(
                    (projectTeam) => projectTeam.id === team.id
                  )}
                  name="teamId"
                  type="checkbox"
                  value={team.id}
                />
                {team.title}
              </label>
            ))}
          </fieldset>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button disabled={pending} type="submit">
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
