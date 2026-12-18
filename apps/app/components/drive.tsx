"use client";

import Link from "next/link";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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

/** Top level › folders › `current` (a document's title); the last item is the open page. */
export function DriveBreadcrumbs({
  base,
  rootTitle,
  path,
  current,
}: {
  base: string;
  rootTitle: string;
  path: FolderSummary[];
  current?: string;
}) {
  const t = useT();
  const items = [
    { title: t(rootTitle), href: `${base}/folder` },
    ...path.map((f) => ({ title: f.title, href: `${base}/folder/${f.id}` })),
  ];
  if (current !== undefined) {
    items.push({ title: current, href: "" });
  }
  return (
    <Breadcrumb>
      <BreadcrumbList className="text-sm">
        {items.map((item, i) => (
          <Fragment key={item.href || "current"}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {i === items.length - 1 ? (
                <BreadcrumbPage className="font-medium">
                  {item.title}
                </BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link href={item.href} />}>
                  {item.title}
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
