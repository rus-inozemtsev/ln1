import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { T } from "@/lib/i18n";

const features = ["Workspaces", "Teams", "Issues", "Documents", "Image annotations", "MCP", "Telegram & Slack"];

/** What a signed-out visitor sees at `/` (proxy.ts rewrites to it). */
export default function LandingPage() {
  return (
    <main className="flex flex-1 bg-linear-to-br from-amber-100 via-orange-50 to-stone-200">
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-6 p-6 text-center">
        <h1 className="text-6xl font-black tracking-tight">LN1</h1>
        <p className="text-lg text-muted-foreground">
          <T>Issue tracker for the AI era: your team and your agents work on the same issues.</T>
        </p>
        <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
          {features.map((feature) => (
            <li key={feature} className="rounded-lg border border-stone-300/60 bg-stone-50/70 px-4 py-3 text-sm font-medium text-stone-800">
              <T>{feature}</T>
            </li>
          ))}
          <li className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-stone-500">
            <T>AI agent</T>
            <span className="rounded-full bg-amber-100 px-2 text-xs text-amber-800"><T>Coming soon</T></span>
          </li>
        </ul>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/signup" className={buttonVariants()}><T>Sign up</T></Link>
          <Link href="/signin" className={buttonVariants({ variant: "outline" })}><T>Sign in</T></Link>
          <Link href="/docs" className={buttonVariants({ variant: "ghost" })}><T>Docs</T></Link>
          <a href="https://github.com/rus-inozemtsev/ln1" className={buttonVariants({ variant: "ghost" })}>GitHub</a>
        </div>
      </div>
    </main>
  );
}
