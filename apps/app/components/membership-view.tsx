"use client";

import { use, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import { PageHeader } from "@/components/page-header";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const ADD_ERRORS: Record<number, string> = {
  404: "Workspace not found",
  409: "Already a member",
  422: "No user with this email",
};

/** Workspace members list and a form that adds an existing user by email as `admin`. */
export function MembershipView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const router = useRouter();
  const t = useT();
  const url = `/api/workspace/${workspaceId}/membership`;
  const { data, error, notFound, mutate } = useApi<Member[]>(url);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    if (!email) return;
    setPending(true);
    setFormError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res.ok) {
        setFormError(t(ADD_ERRORS[res.status] ?? "Could not add member"));
        return;
      }
      form.reset();
      void mutate();
    } catch {
      setFormError(t("Could not add member"));
    } finally {
      setPending(false);
    }
  }

  let body;
  if (notFound) body = <PageStatus>{t("Workspace not found.")}</PageStatus>;
  else if (error) body = <PageStatus>{t("Could not load members.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else
    body = (
      <>
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              name="email"
              type="email"
              required
              placeholder={t("Email")}
              className={inputClass}
            />
            <Button type="submit" disabled={pending}>
              {pending ? t("Adding…") : t("Add member")}
            </Button>
          </div>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
        </form>
        <ul className="flex flex-col">
          {data.map((member) => (
            <li
              key={member.userId}
              className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm hover:bg-muted"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{member.name}</span>
                <span className="truncate text-xs text-muted-foreground">{member.email}</span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{member.role}</span>
            </li>
          ))}
        </ul>
      </>
    );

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
