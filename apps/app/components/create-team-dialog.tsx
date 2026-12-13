"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import type { Team } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useSend } from "@/lib/use-send";

/** "Create team" button and modal. The modal has no URL of its own; on success it navigates to the new team. */
export function CreateTeamDialog({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const send = useSend();
  const t = useT();

  const onSubmit = useCallback(
    async (form: HTMLFormElement) => {
      const title = formValue(form, "title");
      if (!title) {
        return t("Title is required");
      }
      const res = await send("POST", `/api/workspace/${workspaceId}/team`, {
        title,
      });
      if (!res?.ok) {
        return res?.status === 404
          ? t("Workspace not found")
          : t("Could not create team");
      }
      const team: Team = await res.json();
      router.push(`/${workspaceId}/${team.id}`);
    },
    [router, send, t, workspaceId]
  );

  return (
    <FormDialog
      onSubmit={onSubmit}
      pendingLabel={t("Creating…")}
      submitLabel={t("Create")}
      title={t("Create team")}
      trigger={
        <>
          <PlusIcon />
          {t("New team")}
        </>
      }
    >
      <label className="flex flex-col gap-1.5 text-sm">
        {t("Title")}
        <Input autoFocus name="title" required />
      </label>
    </FormDialog>
  );
}
