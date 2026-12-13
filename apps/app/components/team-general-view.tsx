"use client";

import { SaveIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { use, useCallback, useState } from "react";
import { useSWRConfig } from "swr";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Team } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

/** Team settings › General: title and description, and a danger zone to delete the team, like GitHub's repository settings. */
export function TeamGeneralView({
  params,
}: {
  params: Promise<{ workspaceId: string; teamId: string }>;
}) {
  const { workspaceId, teamId } = use(params);
  const t = useT();
  const router = useRouter();
  const { mutate: mutateKey } = useSWRConfig();
  const url = `/api/workspace/${workspaceId}/team/${teamId}`;
  const { data: team, error, notFound, mutate } = useApi<Team>(url);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const title = String(form.get("title") ?? "").trim();
      if (!title) {
        return setSaveError(t("Title is required"));
      }
      setPending(true);
      setSaveError(null);
      setSaved(false);
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: String(form.get("description") ?? ""),
        }),
      }).catch(() => null);
      setPending(false);
      if (res?.status === 401) {
        return router.replace("/signin");
      }
      if (!res?.ok) {
        return setSaveError(t("Could not save settings"));
      }
      setSaved(true);
      void mutate();
      // The sidebar lists team titles from the workspace.
      void mutateKey(`/api/workspace/${workspaceId}`);
    },
    [mutate, mutateKey, router, t, url, workspaceId]
  );

  const onDeleted = useCallback(() => {
    void mutateKey(`/api/workspace/${workspaceId}`);
    router.replace(`/${workspaceId}`);
  }, [mutateKey, router, workspaceId]);

  const header = (
    <PageHeader
      crumbs={[
        { title: t("Settings"), href: `/${workspaceId}/${teamId}/settings` },
        { title: t("General") },
      ]}
    />
  );
  if (notFound) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <PageStatus>{t("Team not found.")}</PageStatus>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <PageStatus>{t("Could not load team.")}</PageStatus>
      </div>
    );
  }
  if (!team) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <PageStatus>{t("Loading…")}</PageStatus>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {header}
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
        <h2 className="text-base font-semibold">{t("Danger zone")}</h2>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-300 p-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{t("Delete this team")}</span>
            <span className="text-muted-foreground text-sm">
              {t(
                "Its issues, statuses and documents are deleted for good. This cannot be undone."
              )}
            </span>
          </div>
          <DeleteTeamDialog onDeleted={onDeleted} team={team} url={url} />
        </div>
      </section>
    </div>
  );
}

/** Asks to type the team's title before deleting it, so a slip of the mouse cannot. */
function DeleteTeamDialog({
  team,
  url,
  onDeleted,
}: {
  team: Team;
  url: string;
  onDeleted: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) {
      setTyped("");
      setError(null);
      setPending(false);
    }
  }, []);

  const onConfirm = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setError(null);
      const res = await fetch(url, { method: "DELETE" }).catch(() => null);
      if (res?.status === 401) {
        return router.replace("/signin");
      }
      // 404 means it is already gone: treat as done.
      if (!res || (!res.ok && res.status !== 404)) {
        setError(t("Could not delete team"));
        setPending(false);
        return;
      }
      setOpen(false);
      onDeleted();
    },
    [onDeleted, router, t, url]
  );

  const onTypedChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => setTyped(e.target.value),
    []
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger
        render={
          <Button
            className="text-destructive hover:text-destructive"
            variant="ghost"
          />
        }
      >
        <Trash2Icon />
        {t("Delete team")}
      </DialogTrigger>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={onConfirm}>
          <DialogHeader>
            <DialogTitle>
              {t("Delete team")} {team.title}
            </DialogTitle>
            <DialogDescription>
              {t(
                "Its issues, statuses and documents are deleted for good. This cannot be undone."
              )}
            </DialogDescription>
          </DialogHeader>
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
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button
              disabled={typed !== team.title || pending}
              type="submit"
              variant="destructive"
            >
              <Trash2Icon />
              {pending ? t("Deleting…") : t("Delete team")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
