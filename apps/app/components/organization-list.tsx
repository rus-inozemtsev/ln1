"use client";

import Link from "next/link";
import { PageStatus } from "@/components/page-status";
import type { Organization } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";

export function OrganizationList() {
  const { data, error } = useApi<Organization[]>("/api/organization");
  const t = useT();

  if (error) {
    return <PageStatus>{t("Could not load organizations.")}</PageStatus>;
  }
  // An empty list is about to be redirected to /organization/new by RequireOrganization.
  if (!data || data.length === 0) {
    return <PageStatus>{t("Loading…")}</PageStatus>;
  }

  return (
    <ul className="flex flex-col">
      {data.map((organization) => (
        <li key={organization.id}>
          <Link
            className="hover:bg-muted block truncate rounded-lg px-3 py-2 text-sm font-medium"
            href={`/${organization.id}`}
          >
            {organization.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
