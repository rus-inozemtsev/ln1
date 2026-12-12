"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

export function SignOutButton() {
  const router = useRouter();
  const t = useT();

  async function signOut() {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.replace("/signin");
    router.refresh();
  }

  return (
    <Button variant="outline" onClick={signOut}>
      {t("Sign out")}
    </Button>
  );
}
