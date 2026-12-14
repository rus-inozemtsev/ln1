"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  title: string;
}

/** The section scrolled to: the last one whose top is in the upper third of the screen, or the last when scrolled to the bottom. */
function sectionInView(items: NavItem[], scroller: Element) {
  const anchors = items.filter((item) => item.href.startsWith("#"));
  if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
    return anchors.at(-1)?.href;
  }
  let found = anchors[0]?.href;
  for (const item of anchors) {
    const top = document
      .querySelector(`[id="${item.href.slice(1)}"]`)
      ?.getBoundingClientRect().top;
    if (top !== undefined && top <= window.innerHeight / 3) {
      found = item.href;
    }
  }
  return found;
}

/** The settings page's own nav: a sticky list beside the forms, a dropdown on mobile. It highlights the section in view. */
export function SettingsNav({ items }: { items: NavItem[] }) {
  const t = useT();
  const [current, setCurrent] = useState<string | undefined>(items[0]?.href);

  useEffect(() => {
    // Capture catches the scroll of whichever element scrolls the page, the window's included.
    const onScroll = (e: Event) => {
      const scroller =
        e.target instanceof Element ? e.target : document.scrollingElement;
      if (scroller) {
        setCurrent(sectionInView(items, scroller));
      }
    };
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () =>
      document.removeEventListener("scroll", onScroll, { capture: true });
  }, [items]);

  const currentTitle = items.find((item) => item.href === current)?.title ?? "";
  return (
    <>
      <nav className="sticky top-4 hidden w-48 shrink-0 md:block">
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                aria-current={item.href === current ? "true" : undefined}
                className={cn(
                  "hover:bg-muted block rounded-lg px-3 py-1.5 text-sm",
                  item.href === current && "bg-muted font-medium"
                )}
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
          {t(currentTitle)}
          <ChevronDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {items.map((item) => (
            <DropdownMenuItem
              key={item.href}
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
