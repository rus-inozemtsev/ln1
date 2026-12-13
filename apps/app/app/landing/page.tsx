import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { T } from "@/lib/i18n";

const features = [
  ["Workspaces", "One place for all of your company's work"],
  ["Teams", "Each team with its own statuses and board"],
  ["Issues", "A list and a kanban board of tasks"],
  ["Documents", "Specs and notes right next to the issues"],
  ["Image annotations", "Mark up screenshots right in the issue"],
  ["MCP", "Claude and other agents work with your issues"],
  ["Telegram & Slack", "Issue updates in your team chat"],
];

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
          <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
            {features.map(([feature, description]) => (
              <li key={feature} className="flex flex-col gap-1 rounded-lg border border-stone-300/60 bg-stone-50/70 px-4 py-3 text-left">
                <span className="text-sm font-medium text-stone-800"><T>{feature}</T></span>
                <span className="text-xs text-stone-500"><T>{description}</T></span>
              </li>
            ))}
            <li className="flex flex-col gap-1 rounded-lg border border-dashed border-amber-200 bg-amber-50/50 px-4 py-3 text-left">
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
