import Link from "next/link";
import { T } from "@/lib/i18n";

/** The public site footer: the landing, the blog and the docs. */
export function SiteFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 p-4 text-sm text-stone-500">
      <span>© LN1</span>
      <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 [&_a]:hover:text-stone-900">
        <a href="/#pricing">
          <T>Pricing</T>
        </a>
        <Link href="/docs">
          <T>Docs</T>
        </Link>
        <Link href="/blog">
          <T>Blog</T>
        </Link>
        <a href="https://github.com/rus-inozemtsev/ln1">GitHub</a>
        <Link href="/signin">
          <T>Sign in</T>
        </Link>
        <Link href="/signup">
          <T>Sign up</T>
        </Link>
        <Link href="/docs/privacy">
          <T>Privacy policy</T>
        </Link>
      </nav>
    </footer>
  );
}
