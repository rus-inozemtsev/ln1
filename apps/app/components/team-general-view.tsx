"use client";

import { SaveIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { use, useCallback, useState } from "react";
import { useSWRConfig } from "swr";
import { FormDialog } from "@/components/form-dialog";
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
import { api } from "@/lib/api";
import type { Team } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { apiKey, useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** Team settings, General section: title and description, and a danger zone to delete the team, like GitHub's repository settings. */
export function TeamGeneralView({
  params,
}: {
  params: Promise<{ organizationId: string; teamId: string }>;
}) {
  const { organizationId, teamId } = use(params);
  const t = useT();
  const router = useRouter();
  const send = useSend();
  const { mutate: mutateKey } = useSWRConfig();
  const {
    data: team,
    error,
    mutate,
  } = useApi(api.organization({ organizationId }).team({ teamId }));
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
      const res = await send(
        api
          .organization({ organizationId })
          .team({ teamId })
          .patch({
            title,
            description: String(new FormData(form).get("description") ?? ""),
          })
      );
      setPending(false);
      if (!res?.response.ok) {
        return setSaveError(t("Could not save settings"));
      }
      setSaved(true);
      void mutate();
      // The sidebar lists team titles from the organization.
      void mutateKey(apiKey(api.organization({ organizationId })));
    },
    [mutate, mutateKey, send, t, teamId, organizationId]
  );

  const onDeleted = useCallback(() => {
    void mutateKey(apiKey(api.organization({ organizationId })));
    router.replace(`/${organizationId}`);
  }, [mutateKey, router, organizationId]);

  if (error || !team) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load team."
        notFound="Team not found."
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="team-title">{t("Title")}</FieldLabel>
            <Input
              defaultValue={team.title}
              id="team-title"
              name="title"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="team-description">
              {t("Description")}
            </FieldLabel>
            <Textarea
              defaultValue={team.description ?? ""}
              id="team-description"
              name="description"
              rows={3}
            />
            <FieldDescription>{t("What the team works on.")}</FieldDescription>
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
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">{t("Danger zone")}</h3>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-300 p-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{t("Delete this team")}</span>
            <span className="text-muted-foreground text-sm">
              {t(
                "Its tasks, statuses and documents are deleted for good. This cannot be undone."
              )}
            </span>
          </div>
          <DeleteTeamDialog onDeleted={onDeleted} team={team} />
        </div>
      </section>
    </div>
  );
}

/** Asks to type the team's title before deleting it, so a slip of the mouse cannot. */
function DeleteTeamDialog({
  team,
  onDeleted,
}: {
  team: Team;
  onDeleted: () => void;
}) {
  const t = useT();
  const send = useSend();
  const [typed, setTyped] = useState("");

  const onSubmit = useCallback(async () => {
    const res = await send(
      api
        .organization({ organizationId: team.organizationId })
        .team({ teamId: team.id })
        .delete()
    );
    // 404 means it is already gone: treat as done.
    if (!res || (!res.response.ok && res.status !== 404)) {
      return t("Could not delete team");
    }
    onDeleted();
  }, [onDeleted, send, t, team]);

  const onClose = useCallback(() => setTyped(""), []);
  const onTypedChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setTyped(e.target.value),
    []
  );

  return (
    <FormDialog
      description={t(
        "Its tasks, statuses and documents are deleted for good. This cannot be undone."
      )}
      destructive
      disabled={typed !== team.title}
      onClose={onClose}
      onSubmit={onSubmit}
      pendingLabel={t("Deleting…")}
      submitLabel={t("Delete team")}
      title={`${t("Delete team")} ${team.title}`}
      trigger={
        <>
          <Trash2Icon />
          {t("Delete team")}
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="confirm-team-title">
          {t("To confirm, type the team's title:")} <b>{team.title}</b>
        </FieldLabel>
        <Input
          autoComplete="off"
          autoFocus
          id="confirm-team-title"
          onChange={onTypedChange}
          value={typed}
        />
      </Field>
    </FormDialog>
  );
}
