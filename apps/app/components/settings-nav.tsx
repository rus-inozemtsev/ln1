"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";

/** The settings page's own nav: a sticky list beside the forms, a dropdown on mobile. */
export function SettingsNav({
  items,
}: {
  items: { href: string; title: string }[];
}) {
  const t = useT();
  // The dropdown shows the section last picked, the first one until then.
  const [current, setCurrent] = useState(items[0]?.title ?? "");
  const onPick = useCallback(
    (e: MouseEvent<HTMLElement>) =>
      setCurrent(e.currentTarget.dataset.title ?? ""),
    []
  );
  return (
    <>
      <nav className="sticky top-4 hidden w-48 shrink-0 md:block">
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                className="hover:bg-muted block rounded-lg px-3 py-1.5 text-sm"
                href={item.href}
              >
                {t(item.title)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button className="self-start md:hidden" variant="outline" />}
        >
          {t(current)}
          <ChevronDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {items.map((item) => (
            <DropdownMenuItem
              data-title={item.title}
              key={item.href}
              onClick={onPick}
              render={<Link href={item.href} />}
            >
              {t(item.title)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
