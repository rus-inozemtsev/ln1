"use client";

import { SaveIcon } from "lucide-react";
import type { FormEvent } from "react";
import { use, useCallback, useState } from "react";
import { useSWRConfig } from "swr";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { WorkspaceWithTeams } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** Workspace settings › General: title and description. */
export function WorkspaceGeneralView({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const t = useT();
  const send = useSend();
  const { mutate: mutateKey } = useSWRConfig();
  const url = `/api/workspace/${workspaceId}`;
  const { data: workspace, error, mutate } = useApi<WorkspaceWithTeams>(url);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const title = formValue(form, "title");
      if (!title) {
        return setSaveError(t("Title is required"));
      }
      setPending(true);
      setSaveError(null);
      setSaved(false);
      const res = await send("PATCH", url, {
        title,
        description: String(new FormData(form).get("description") ?? ""),
      });
      setPending(false);
      if (!res?.ok) {
        return setSaveError(t("Could not save settings"));
      }
      setSaved(true);
      void mutate();
      // The workspace switcher lists workspace titles.
      void mutateKey("/api/workspace");
    },
    [mutate, mutateKey, send, t, url]
  );

  const header = (
    <PageHeader
      crumbs={[
        { title: t("Settings"), href: `/${workspaceId}/settings` },
        { title: t("General") },
      ]}
    />
  );
  if (error || !workspace) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <QueryStatus
          error={error}
          failed="Could not load workspace."
          notFound="Workspace not found."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {header}
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="workspace-title">{t("Title")}</FieldLabel>
            <Input
              defaultValue={workspace.title}
              id="workspace-title"
              name="title"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="workspace-description">
              {t("Description")}
            </FieldLabel>
            <Textarea
              defaultValue={workspace.description ?? ""}
              id="workspace-description"
              name="description"
              rows={3}
            />
            <FieldDescription>
              {t("What the workspace is for.")}
            </FieldDescription>
          </Field>
        </FieldGroup>
        {saveError ? (
          <p className="text-destructive text-sm">{saveError}</p>
        ) : null}
        <div className="flex items-center gap-3">
          <Button disabled={pending} type="submit" variant="ghost">
            <SaveIcon />
            {pending ? t("Saving…") : t("Save")}
          </Button>
          {saved ? (
            <span className="text-muted-foreground text-sm">{t("Saved")}</span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
