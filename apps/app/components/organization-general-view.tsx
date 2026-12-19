"use client";

import { SaveIcon } from "lucide-react";
import type { FormEvent } from "react";
import { use, useCallback, useState } from "react";
import { useSWRConfig } from "swr";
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
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { apiKey, useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** Organization settings, General section: title and description. */
export function OrganizationGeneralView({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = use(params);
  const t = useT();
  const send = useSend();
  const { mutate: mutateKey } = useSWRConfig();
  const {
    data: organization,
    error,
    mutate,
  } = useApi(api.organization({ organizationId }));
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
        api.organization({ organizationId }).patch({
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
      // The organization switcher lists organization titles.
      void mutateKey(apiKey(api.organization));
    },
    [mutate, mutateKey, organizationId, send, t]
  );

  if (error || !organization) {
    return (
      <QueryStatus
        error={error}
        failed="Could not load organization."
        notFound="Organization not found."
      />
    );
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="organization-title">{t("Title")}</FieldLabel>
          <Input
            defaultValue={organization.title}
            id="organization-title"
            name="title"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="organization-description">
            {t("Description")}
          </FieldLabel>
          <Textarea
            defaultValue={organization.description ?? ""}
            id="organization-description"
            name="description"
            rows={3}
          />
          <FieldDescription>
            {t("What the organization is for.")}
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
  );
}
