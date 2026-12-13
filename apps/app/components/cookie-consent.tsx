"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { T } from "@/lib/i18n";

const KEY = "cookie-consent";

/** One-time notice about our essential cookies; the choice lives in localStorage. */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  // Read after mount so the server HTML never differs from the first client render.
  useEffect(() => setOpen(!localStorage.getItem(KEY)), []);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookies"
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700 shadow-lg sm:left-auto sm:max-w-sm"
    >
      <p>
        <T>
          We use only essential cookies: to keep you signed in and remember your settings. No ads or
          tracking.
        </T>{" "}
        <Link href="/docs/privacy" className="underline underline-offset-4">
          <T>Privacy policy</T>
        </Link>
      </p>
      <Button
        className="self-end"
        onClick={() => {
          localStorage.setItem(KEY, "accepted");
          setOpen(false);
        }}
      >
        <T>Got it</T>
      </Button>
    </div>
  );
}
