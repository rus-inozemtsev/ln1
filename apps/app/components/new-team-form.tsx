"use client";

import { useParams, useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useCallback, useState } from "react";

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
import type { Team } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

/** Creates a team and opens it. Copy matches docs/pages/new-team.md. */
export function NewTeamForm() {
  const router = useRouter();
  const t = useT();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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

      const res = await fetch(`/api/workspace/${workspaceId}/team`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }).catch(() => null);

      if (res?.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res?.ok) {
        setError(t("Could not create team"));
        setPending(false);
        return;
      }
      const team: Team = await res.json();
      router.replace(`/${workspaceId}/${team.id}`);
    },
    [router, t, workspaceId]
  );

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{t("Create a team")}</CardTitle>
        <CardDescription>
          {t(
            "A team is a group inside a workspace that works on one area, for example Engineering or Design. It has its own statuses and issues."
          )}
        </CardDescription>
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
                {pending ? t("Creating…") : t("Create team")}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
