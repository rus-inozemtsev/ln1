import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { T } from "@/lib/i18n";

const links = (
  <>
    <Link href="/docs" className={buttonVariants({ variant: "ghost" })}>
      <T>Docs</T>
    </Link>
    <Link href="/blog" className={buttonVariants({ variant: "ghost" })}>
      <T>Blog</T>
    </Link>
    <a
      href="https://github.com/rus-inozemtsev/ln1"
      className={buttonVariants({ variant: "ghost" })}
    >
      GitHub
    </a>
    <Link href="/signin" className={buttonVariants({ variant: "outline" })}>
      <T>Sign in</T>
    </Link>
    <Link href="/signup" className={buttonVariants()}>
      <T>Sign up</T>
    </Link>
  </>
);

/** The public site header: the landing, the blog and the docs. */
export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
      <Link href="/" className="flex items-center gap-2 font-bold">
        <img src="/icon-192.png" alt="" className="size-6 rounded-md" />
        LN1
      </Link>
      <nav className="hidden items-center gap-2 sm:flex">
        <a href="/#pricing" className={buttonVariants({ variant: "ghost" })}>
          <T>Pricing</T>
        </a>
        {links}
      </nav>
      <Sheet>
        <SheetTrigger
          className={buttonVariants({ variant: "ghost", size: "icon", className: "sm:hidden" })}
          aria-label="Menu"
        >
          <MenuIcon />
        </SheetTrigger>
        <SheetContent className="p-6">
          <SheetTitle>LN1</SheetTitle>
          <nav className="flex flex-col gap-2">
            {/* An in-page anchor doesn't unmount the page, so close the sheet by hand. */}
            <SheetClose
              nativeButton={false}
              render={<a href="/#pricing" />}
              className={buttonVariants({ variant: "ghost" })}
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
