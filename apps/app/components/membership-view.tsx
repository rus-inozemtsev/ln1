"use client";

import type { FormEvent, ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/api-types";
import { formValue } from "@/lib/form-value";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { useSend } from "@/lib/use-send";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const ADD_ERRORS: Record<number, string> = {
  404: "Workspace not found",
  409: "Already a member",
  422: "No user with this email",
};

/** Workspace members list and a form that adds an existing user by email as `admin`. */
export function MembershipView({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const send = useSend();
  const t = useT();
  const url = `/api/workspace/${workspaceId}/membership`;
  const { data, error, notFound, mutate } = useApi<Member[]>(url);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const email = formValue(form, "email");
      if (!email) {
        return;
      }
      setPending(true);
      setFormError(null);
      const res = await send("POST", url, { email });
      setPending(false);
      if (!res?.ok) {
        setFormError(t(ADD_ERRORS[res?.status ?? 0] ?? "Could not add member"));
        return;
      }
      form.reset();
      void mutate();
    },
    [mutate, send, t, url]
  );

  let body: ReactNode;
  if (notFound) {
    body = <PageStatus>{t("Workspace not found.")}</PageStatus>;
  } else if (error) {
    body = <PageStatus>{t("Could not load members.")}</PageStatus>;
  } else if (data) {
    body = (
      <>
        <form className="flex flex-col gap-2" onSubmit={onSubmit}>
          <div className="flex gap-2">
            <input
              className={inputClass}
              name="email"
              placeholder={t("Email")}
              required
              type="email"
            />
            <Button disabled={pending} type="submit">
              {pending ? t("Adding…") : t("Add member")}
            </Button>
          </div>
          {formError ? (
            <p className="text-destructive text-sm">{formError}</p>
          ) : null}
        </form>
        <ul className="flex flex-col">
          {data.map((member) => (
            <li
              className="hover:bg-muted flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm"
              key={member.userId}
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{member.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {member.email}
                </span>
              </div>
              <span className="text-muted-foreground shrink-0 text-xs">
                {member.role}
              </span>
            </li>
          ))}
        </ul>
      </>
    );
  } else {
    body = <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: t("Settings"), href: `/${workspaceId}/settings` },
          { title: t("Members") },
        ]}
      />
      {body}
    </div>
  );
}
