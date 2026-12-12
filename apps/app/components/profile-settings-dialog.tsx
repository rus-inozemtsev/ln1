"use client"

import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { setLocaleCookie, useLocale, useT } from "@/lib/i18n"
import { locales, type Locale } from "@/lib/locales"

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"

/** The user's own settings; for now only the interface language, applied on change. */
export function ProfileSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const locale = useLocale()
  const t = useT()

  function onLocaleChange(next: Locale) {
    setLocaleCookie(next)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Profile settings")}</DialogTitle>
        </DialogHeader>
        <label className="flex flex-col gap-1.5 text-sm">
          {t("Language")}
          <select
            value={locale}
            onChange={(e) => onLocaleChange(e.target.value as Locale)}
            className={selectClass}
          >
            {Object.entries(locales).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </DialogContent>
    </Dialog>
  )
}
