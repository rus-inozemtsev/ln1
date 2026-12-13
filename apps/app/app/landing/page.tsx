import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Each cell gets its own faint, lopsided gradient border.
const features = [
  ["Workspaces", "One place for all of your company's work", "before:bg-linear-to-br before:from-stone-300 before:via-transparent before:to-stone-200"],
  ["Teams", "Each team with its own statuses and board", "before:bg-linear-65 before:from-transparent before:via-stone-300 before:to-transparent"],
  ["Issues", "A list and a kanban board of tasks", "before:bg-linear-to-bl before:from-amber-200 before:via-transparent before:to-stone-300"],
  ["Documents", "Specs and notes right next to the issues", "before:bg-linear-160 before:from-stone-200 before:via-stone-300/40 before:to-transparent"],
  ["Image annotations", "Mark up screenshots right in the issue", "before:bg-linear-to-tr before:from-transparent before:via-amber-200 before:to-stone-200"],
  ["MCP", "Claude and other agents work with your issues", "before:bg-linear-200 before:from-stone-300 before:to-transparent"],
  ["Telegram & Slack", "Issue updates in your team chat", "before:bg-linear-to-r before:from-stone-200 before:via-transparent before:to-amber-200"],
];

const cell =
  "relative flex flex-col gap-1 px-4 py-4 text-left before:pointer-events-none before:absolute before:inset-0 before:p-px before:[mask:linear-gradient(black,black)_content-box_exclude,linear-gradient(black,black)]";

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
        <Link href="/" className="flex items-center gap-2 font-semibold">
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
          <h1 className="text-6xl font-black tracking-tight">LN1</h1>
          <p className="text-lg text-muted-foreground">
            <T>Issue tracker for the AI era: your team and your agents work on the same issues.</T>
          </p>
          <ul className="grid w-full grid-cols-2 sm:grid-cols-3">
            {features.map(([feature, description, border]) => (
              <li key={feature} className={cn(cell, border)}>
                <span className="text-sm font-medium text-stone-800"><T>{feature}</T></span>
                <span className="text-xs text-stone-500"><T>{description}</T></span>
              </li>
            ))}
            <li className={cn(cell, "before:bg-linear-to-tl before:from-amber-300/70 before:via-transparent before:to-stone-200")}>
              <span className="flex items-center gap-2 text-sm font-medium text-stone-600">
                <T>AI agent</T>
                <span className="rounded-full bg-amber-100 px-2 text-xs text-amber-800"><T>Coming soon</T></span>
              </span>
              <span className="text-xs text-stone-500"><T>Picks up issues and does them on its own</T></span>
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
