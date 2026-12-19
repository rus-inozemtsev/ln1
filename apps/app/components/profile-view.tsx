"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { use, useCallback, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { formValue } from "@/lib/form-value";
import { setLocaleCookie, useLocale, useT } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { locales } from "@/lib/locales";
import { useSend } from "@/lib/use-send";
import { useSession } from "@/lib/use-session";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The user's own settings: name, saved with a button, and interface language, applied on change. */
export function ProfileView({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = use(params);
  const router = useRouter();
  const send = useSend();
  const t = useT();
  const locale = useLocale();
  const { data, error, mutate } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const name = formValue(e.currentTarget, "name");
      if (!name) {
        setFormError(t("Full name is required"));
        return;
      }
      setPending(true);
      setFormError(null);
      setSaved(false);
      const res = await send(
        fetch("/api/auth/update-user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        })
      );
      setPending(false);
      if (!res?.ok) {
        setFormError(t("Could not save settings"));
        return;
      }
      setSaved(true);
      void mutate();
    },
    [mutate, send, t]
  );

  const onLocaleChange = useCallback(
    async (e: ChangeEvent<HTMLSelectElement>) => {
      await setLocaleCookie(e.target.value as Locale);
      router.refresh();
    },
    [router]
  );
  const clearSaved = useCallback(() => setSaved(false), []);

  let body: ReactNode;
  if (error || !data) {
    body = <QueryStatus error={error} failed="Could not load the profile." />;
  } else {
    body = (
      <div className="flex flex-col gap-6">
        <form className="flex flex-col gap-2" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Full name")}
            <div className="flex gap-2">
              <input
                className={inputClass}
                defaultValue={data.user.name}
                name="name"
                onChange={clearSaved}
                required
              />
              <Button disabled={pending} type="submit">
                {pending ? t("Saving…") : t("Save")}
              </Button>
            </div>
          </label>
          {formError ? (
            <p className="text-destructive text-sm">{formError}</p>
          ) : null}
          {saved ? (
            <p className="text-muted-foreground text-sm">{t("Saved")}</p>
          ) : null}
        </form>
        <label className="flex flex-col gap-1.5 text-sm">
          {t("Language")}
          <select
            className={inputClass}
            onChange={onLocaleChange}
            value={locale}
          >
            {Object.entries(locales).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        crumbs={[
          { title: t("Settings"), href: `/${organizationId}/settings` },
          { title: t("Profile settings") },
        ]}
      />
      {body}
    </div>
  );
}
