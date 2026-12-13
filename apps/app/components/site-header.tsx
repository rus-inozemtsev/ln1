import { MenuIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { T } from "@/lib/i18n";

const links = (
  <>
    <Link className={buttonVariants({ variant: "ghost" })} href="/docs">
      <T>Docs</T>
    </Link>
    <Link className={buttonVariants({ variant: "ghost" })} href="/blog">
      <T>Blog</T>
    </Link>
    <a
      className={buttonVariants({ variant: "ghost" })}
      href="https://github.com/rus-inozemtsev/ln1"
    >
      GitHub
    </a>
    <Link className={buttonVariants({ variant: "outline" })} href="/signin">
      <T>Sign in</T>
    </Link>
    <Link className={buttonVariants()} href="/signup">
      <T>Sign up</T>
    </Link>
  </>
);

/** The public site header: the landing, the blog and the docs. */
export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
      <Link className="flex items-center gap-2 font-bold" href="/">
        <Image
          alt=""
          className="size-6 rounded-md"
          height={24}
          src="/icon-192.png"
          width={24}
        />
        LN1
      </Link>
      <nav className="hidden items-center gap-2 sm:flex">
        <a className={buttonVariants({ variant: "ghost" })} href="/#pricing">
          <T>Pricing</T>
        </a>
        {links}
      </nav>
      <Sheet>
        <SheetTrigger
          aria-label="Menu"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "sm:hidden",
          })}
        >
          <MenuIcon />
        </SheetTrigger>
        <SheetContent className="p-6">
          <SheetTitle>LN1</SheetTitle>
          <nav className="flex flex-col gap-2">
            {/* An in-page anchor doesn't unmount the page, so close the sheet by hand. */}
            <SheetClose
              className={buttonVariants({ variant: "ghost" })}
              nativeButton={false}
              render={<a href="/#pricing" />}
            >
              <T>Pricing</T>
            </SheetClose>
            {links}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
