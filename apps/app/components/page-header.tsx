"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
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
            <Fragment key={i}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0">
                {i === crumbs.length - 1 ? (
                  <h1 className="truncate font-medium text-foreground">{crumb.title}</h1>
                ) : crumb.href ? (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.title}</BreadcrumbLink>
                ) : (
                  <span className="truncate">{crumb.title}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      {children && <div className="flex items-center gap-1">{children}</div>}
    </div>
  );
}
