"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** The bar atop every page: breadcrumbs ending in the page title (its h1), then the page's actions. */
export function PageHeader({
  crumbs,
  children,
}: {
  crumbs: { title: ReactNode; href?: string }[];
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-2">
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="text-sm">
          {crumbs.map((crumb, i) => (
            <Fragment
              // A page has one crumb without a link, so link and title tell them apart.
              key={
                crumb.href ??
                (typeof crumb.title === "string" ? crumb.title : "page")
              }
            >
              {i > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                <Crumb crumb={crumb} last={i === crumbs.length - 1} />
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      {children ? (
        <div className="flex items-center gap-1">{children}</div>
      ) : null}
    </div>
  );
}

function Crumb({
  crumb,
  last,
}: {
  crumb: { title: ReactNode; href?: string };
  last: boolean;
}) {
  if (last) {
    return (
      <h1 className="text-foreground truncate font-medium">{crumb.title}</h1>
    );
  }
  if (crumb.href) {
    return (
      <BreadcrumbLink render={<Link href={crumb.href} />}>
        {crumb.title}
      </BreadcrumbLink>
    );
  }
  return <span className="truncate">{crumb.title}</span>;
}
