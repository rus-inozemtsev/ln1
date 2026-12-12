"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
  const { data: workspace } = useApi<WorkspaceWithTeams>(`/api/workspace/${workspaceId}`);
  const { data: session } = useApi<{ user: { id: string } } | null>("/api/auth/get-session");
  const [open, setOpen] = useState(false);
  // undefined until picked: a new project is then led by its creator, so show the signed-in user.
  const [leadId, setLeadId] = useState<string | null | undefined>(project?.leadId);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isEdit = project !== undefined;
  const failMessage = isEdit ? "Could not save project" : "Could not create project";

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setError(null);
      setPending(false);
      setLeadId(project?.leadId);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const teamIds = form.getAll("teamId").map(String);
    if (!title) return setError("Title is required");
    if (teamIds.length === 0) return setError("Pick at least one team");
    setPending(true);
    setError(null);

    const base = `/api/workspace/${workspaceId}/project`;
    const res = await fetch(isEdit ? `${base}/${project.id}` : base, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      // An edit always sends the lead (PATCH replaces it); a new project omits an untouched one.
      body: JSON.stringify({ title, teamIds, leadId: isEdit ? (leadId ?? null) : leadId }),
    }).catch(() => null);
    if (res?.status === 401) {
      router.replace("/signin");
      return;
    }
    if (!res?.ok) {
      setError(res?.status === 422 ? (await res.text()) || failMessage : failMessage);
      setPending(false);
      return;
    }
    const saved: Project = await res.json();
    onOpenChange(false);
    onSaved(saved);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={isEdit ? <Button variant="outline" /> : <Button />}>
        {isEdit ? "Edit" : "Create project"}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit project" : "Create project"}</DialogTitle>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm">
            Title
            <input name="title" required autoFocus defaultValue={project?.title} className={inputClass} />
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            Lead
            <MemberPicker
              workspaceId={workspaceId}
              label="Lead"
              placeholder="No lead"
              value={leadId === undefined ? (session?.user.id ?? null) : leadId}
              onChange={setLeadId}
            />
          </div>
          <fieldset className="flex flex-col gap-1.5 text-sm">
            <legend className="mb-1.5">Teams</legend>
            {workspace?.teams.map((team) => (
              <label key={team.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="teamId"
                  value={team.id}
                  defaultChecked={project?.teams.some((t) => t.id === team.id)}
                />
                {team.title}
              </label>
            ))}
          </fieldset>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {isEdit ? (pending ? "Saving…" : "Save") : pending ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
