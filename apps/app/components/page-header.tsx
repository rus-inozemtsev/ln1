"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** The bar atop every page, rendered into the layout header next to the sidebar trigger: breadcrumbs ending in the page title (its h1), then the page's actions. */
export function PageHeader({
  crumbs,
  children,
}: {
  crumbs: { title: ReactNode; href?: string }[];
  children?: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(
    () => setSlot(document.querySelector<HTMLElement>("#page-header")),
    []
  );
  if (!slot) {
    return null;
  }
  return createPortal(
    <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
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
    </div>,
    slot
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
