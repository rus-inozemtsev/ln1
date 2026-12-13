import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Each cell: a lopsided neon border that fades out on some sides and slowly shimmers.
const features = [
  ["Workspaces", "One place for all of your company's work", "before:bg-linear-to-br before:from-rose-400 before:via-transparent before:to-orange-300"],
  ["Teams", "Each team with its own statuses and board", "before:bg-linear-65 before:from-transparent before:via-orange-400 before:to-transparent before:[animation-delay:-2s]"],
  ["Issues", "A list and a kanban board of tasks", "before:bg-linear-to-bl before:from-amber-400 before:via-transparent before:to-transparent before:[animation-delay:-5s]"],
  ["Documents", "Specs and notes right next to the issues", "before:bg-linear-160 before:from-transparent before:via-lime-400 before:to-yellow-300 before:[animation-delay:-1s]"],
  ["Image annotations", "Mark up screenshots right in the issue", "before:bg-linear-to-tr before:from-pink-400 before:via-transparent before:to-rose-300 before:[animation-delay:-4s]"],
  ["MCP", "Claude and other agents work with your issues", "before:bg-linear-200 before:from-fuchsia-400 before:to-transparent before:[animation-delay:-3s]"],
  ["Telegram & Slack", "Issue updates in your team chat", "before:bg-linear-to-r before:from-transparent before:via-yellow-400 before:to-orange-400 before:[animation-delay:-6s]"],
];

const cell =
  "relative flex flex-col gap-1 px-4 py-4 text-left before:pointer-events-none before:absolute before:inset-0 before:bg-size-[300%_300%] before:p-px before:[mask:linear-gradient(black,black)_content-box_exclude,linear-gradient(black,black)] motion-safe:before:animate-border-shimmer";

const links = (
  <>
    <Link href="/docs" className={buttonVariants({ variant: "ghost" })}><T>Docs</T></Link>
    <a href="https://github.com/rus-inozemtsev/ln1" className={buttonVariants({ variant: "ghost" })}>GitHub</a>
    <Link href="/signin" className={buttonVariants({ variant: "outline" })}><T>Sign in</T></Link>
    <Link href="/signup" className={buttonVariants()}><T>Sign up</T></Link>
  </>
);

/** What a signed-out visitor sees at `/` (proxy.ts rewrites to it). */
export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-linear-to-br from-stone-50 via-orange-50/40 to-stone-100">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <img src="/icon-192.png" alt="" className="size-6 rounded-md" />
          LN1
        </Link>
        <nav className="hidden items-center gap-2 sm:flex">{links}</nav>
        <Sheet>
          <SheetTrigger className={buttonVariants({ variant: "ghost", size: "icon", className: "sm:hidden" })} aria-label="Menu">
            <MenuIcon />
          </SheetTrigger>
          <SheetContent className="p-6">
            <SheetTitle>LN1</SheetTitle>
            <nav className="flex flex-col gap-2">{links}</nav>
          </SheetContent>
        </Sheet>
      </header>
      <main className="flex flex-1">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-6 p-6 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-balance text-stone-900 sm:text-4xl">
            <T>Issue tracker for the AI era: your team and your agents work on the same issues.</T>
          </h1>
          <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
            {features.map(([feature, description, border]) => (
              <li key={feature} className={cn(cell, border)}>
                <span className="text-sm font-medium text-stone-800"><T>{feature}</T></span>
                <span className="text-xs text-stone-500"><T>{description}</T></span>
              </li>
            ))}
            <li className={cn(cell, "before:bg-linear-to-tl before:from-fuchsia-400 before:via-transparent before:to-orange-400 before:[animation-delay:-7s]")}>
              <span className="flex items-center gap-2 text-sm font-medium text-stone-600">
                <T>AI agent</T>
                <span className="rounded-full bg-amber-100 px-2 text-xs text-amber-800"><T>Coming soon</T></span>
              </span>
              <span className="text-xs text-stone-500"><T>Picks up issues and does them on its own</T></span>
            </li>
          </ul>
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 p-4 text-sm text-stone-500">
        <span>© LN1</span>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 [&_a]:hover:text-stone-900">
          <Link href="/docs"><T>Docs</T></Link>
          <a href="https://github.com/rus-inozemtsev/ln1">GitHub</a>
          <Link href="/signin"><T>Sign in</T></Link>
          <Link href="/signup"><T>Sign up</T></Link>
          <Link href="/docs/privacy"><T>Privacy policy</T></Link>
        </nav>
      </footer>
    </div>
  );
}
