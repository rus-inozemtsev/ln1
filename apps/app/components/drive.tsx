"use client";

import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import type { FolderSummary } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

/** The API space, page URL base and top-level title of the organization's, a team's or the user's personal documents. */
export function driveSpace(
  organizationId: string,
  personal: boolean,
  teamId?: string
) {
  if (personal) {
    return {
      space: "personal",
      base: `/${organizationId}/personal`,
      rootTitle: "Personal documents",
    };
  }
  if (teamId) {
    return {
      space: `team-${teamId}`,
      base: `/${organizationId}/${teamId}`,
      rootTitle: "Team documents",
    };
  }
  return {
    space: organizationId,
    base: `/${organizationId}`,
    rootTitle: "Documents",
  };
}

/** Top level › folders › `current` (a document's title) in the page header, followed by the page's actions. */
export function DriveBreadcrumbs({
  base,
  rootTitle,
  path,
  current,
  children,
}: {
  base: string;
  rootTitle: string;
  path: FolderSummary[];
  current?: string;
  children?: ReactNode;
}) {
  const t = useT();
  const crumbs: { title: ReactNode; href?: string }[] = [
    { title: t(rootTitle), href: `${base}/folder` },
    ...path.map((f) => ({ title: f.title, href: `${base}/folder/${f.id}` })),
  ];
  if (current !== undefined) {
    crumbs.push({ title: current });
  }
  return <PageHeader crumbs={crumbs}>{children}</PageHeader>;
}
