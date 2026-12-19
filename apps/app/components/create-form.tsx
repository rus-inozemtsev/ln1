"use client";

import { useParams, useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useCallback, useState } from "react";
import { mutate } from "swr";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { apiKey, fetchApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

/** Copy matches docs/pages/new-organization.md and docs/pages/new-team.md. */
const COPY = {
  organization: {
    title: "Create an organization",
    description:
      "An organization is your company. It holds your teams and their tasks. Everyone you add to it sees the same teams and tasks.",
    submit: "Create organization",
    failure: "Could not create organization",
  },
  team: {
    title: "Create a team",
    description:
      "A team is a group inside an organization that works on one area, for example Engineering or Design. It has its own statuses and tasks.",
    submit: "Create team",
    failure: "Could not create team",
  },
};

/** Creates an organization, or a team in the organization of the URL, and opens it. */
export function CreateForm({ kind }: { kind: keyof typeof COPY }) {
  const router = useRouter();
  const send = useSend();
  const t = useT();
  const { organizationId } = useParams<{ organizationId?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const copy = COPY[kind];
  const base = kind === "team" ? `/${organizationId}` : "";

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const title = formValue(e.currentTarget, "title");
      if (!title) {
        setError(t("Title is required"));
        return;
      }
      setPending(true);
      setError(null);
      const res = await send(
        kind === "team"
          ? api
              .organization({ organizationId: organizationId ?? "" })
              .team.post({
                title,
              })
          : api.organization.post({ title })
      );
      if (!res?.data) {
        setError(t(copy.failure));
        setPending(false);
        return;
      }
      // The list the new item joins; RequireOrganization would send a stale empty one back here.
      // Fetched here: nothing on this page uses the key, so a plain `mutate(key)` would not refetch.
      const list =
        kind === "team"
          ? api.organization({ organizationId: organizationId ?? "" })
          : api.organization;
      await mutate(apiKey(list), fetchApi(list));
      router.replace(`${base}/${res.data.id}`);
    },
    [base, copy, kind, organizationId, router, send, t]
  );

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{t(copy.title)}</CardTitle>
        <CardDescription>{t(copy.description)}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="title">{t("Title")}</FieldLabel>
              <Input autoFocus id="title" name="title" required />
            </Field>
            {error ? <FieldError>{error}</FieldError> : null}
            <Field>
              <Button disabled={pending} type="submit">
                {pending ? t("Creating…") : t(copy.submit)}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
