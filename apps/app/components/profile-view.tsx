"use client";

import { use, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { setLocaleCookie, useLocale, useT } from "@/lib/i18n";
import { locales, type Locale } from "@/lib/locales";
import { useApi } from "@/lib/use-api";

const inputClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Session = { user: { name: string } } | null;

/** The user's own settings: name, saved with a button, and interface language, applied on change. */
export function ProfileView({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const { data, error, mutate } = useApi<Session>("/api/auth/get-session");
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (!name) {
      setFormError(t("Full name is required"));
      return;
    }
    setPending(true);
    setFormError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/auth/update-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (!res.ok) {
        setFormError(t("Could not save settings"));
        return;
      }
      setSaved(true);
      void mutate();
    } catch {
      setFormError(t("Could not save settings"));
    } finally {
      setPending(false);
    }
  }

  function onLocaleChange(next: Locale) {
    setLocaleCookie(next);
    router.refresh();
  }

  let body;
  if (error) body = <PageStatus>{t("Could not load the profile.")}</PageStatus>;
  else if (!data) body = <PageStatus>{t("Loading…")}</PageStatus>;
  else
    body = (
      <div className="flex flex-col gap-6">
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-sm">
            {t("Full name")}
            <div className="flex gap-2">
              <input
                name="name"
                required
                defaultValue={data.user.name}
                onChange={() => setSaved(false)}
                className={inputClass}
              />
              <Button type="submit" disabled={pending}>
                {pending ? t("Saving…") : t("Save")}
              </Button>
            </div>
          </label>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
          {saved && <p className="text-sm text-muted-foreground">{t("Saved")}</p>}
        </form>
        <label className="flex flex-col gap-1.5 text-sm">
          {t("Language")}
          <select
            value={locale}
            onChange={(e) => onLocaleChange(e.target.value as Locale)}
            className={inputClass}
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link href={`/${workspaceId}`} className="text-sm text-muted-foreground underline">
          {t("Back to workspace")}
        </Link>
        <h1 className="text-2xl font-semibold">{t("Profile settings")}</h1>
      </div>
      {body}
    </div>
  );
}
