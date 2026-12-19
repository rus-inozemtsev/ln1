"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { FormDialog } from "@/components/form-dialog";
import { MemberPicker } from "@/components/member-picker";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { Project } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";
import { useSession } from "@/lib/use-session";

/**
 * "Create project" modal, or "Edit project" modal when `project` is given: title, lead and teams.
 * On success it closes and calls `onSaved` with the saved project.
 */
export function ProjectDialog({
  organizationId,
  project,
  onSaved,
}: {
  organizationId: string;
  project?: Project;
  onSaved: (project: Project) => void;
}) {
  const send = useSend();
  const t = useT();
  const { data: organization } = useApi(api.organization({ organizationId }));
  const { data: session } = useSession();
  // undefined until picked: a new project is then led by its creator, so show the signed-in user.
  const [leadId, setLeadId] = useState<string | null | undefined>(
    project?.leadId
  );
  const isEdit = project !== undefined;

  const onClose = useCallback(() => setLeadId(project?.leadId), [project]);

  const onSubmit = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      const teamIds = new FormData(form).getAll("teamId").map(String);
      if (!title) {
        return t("Title is required");
      }
      if (teamIds.length === 0) {
        return t("Pick at least one team");
      }
      const projects = api.organization({ organizationId }).project;
      const res = await send(
        // An edit always sends the lead (PATCH replaces it); a new project omits an untouched one.
        project
          ? projects({ projectId: project.id }).patch({
              title,
              teamIds,
              leadId: leadId ?? null,
            })
          : projects.post({ title, teamIds, leadId })
      );
      if (!res?.data) {
        const failure = project
          ? t("Could not save project")
          : t("Could not create project");
        const message = res?.error?.value;
        return res?.status === 422
          ? (typeof message === "string" && message) || failure
          : failure;
      }
      onSaved(res.data);
    },
    [leadId, onSaved, project, send, t, organizationId]
  );

  return (
    <FormDialog
      onClose={onClose}
      onSubmit={onSubmit}
      pendingLabel={isEdit ? t("Saving…") : t("Creating…")}
      submitLabel={isEdit ? t("Save") : t("Create")}
      title={isEdit ? t("Edit project") : t("Create project")}
      trigger={
        <>
          {isEdit ? <PencilIcon /> : <PlusIcon />}
          {isEdit ? t("Edit") : t("New project")}
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <Input autoFocus defaultValue={project?.title} name="title" required />
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        {t("Lead")}
        <MemberPicker
          label={t("Lead")}
          onChange={setLeadId}
          organizationId={organizationId}
          placeholder={t("No lead")}
          value={leadId === undefined ? (session?.user.id ?? null) : leadId}
        />
      </div>
      <fieldset className="flex flex-col gap-1.5 text-sm">
        <legend className="mb-1.5">{t("Teams")}</legend>
        {organization?.teams.map((team) => (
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
    </FormDialog>
  );
}
