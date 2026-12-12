import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { T } from "@/lib/i18n";

/** What a signed-out visitor sees at `/` (proxy.ts rewrites to it). */
export default function LandingPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">LN1</h1>
      <p className="text-lg text-muted-foreground">
        <T>Issue tracker for the AI era: your team and your agents work on the same issues.</T>
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/signup" className={buttonVariants()}><T>Sign up</T></Link>
        <Link href="/signin" className={buttonVariants({ variant: "outline" })}><T>Sign in</T></Link>
        <Link href="/docs" className={buttonVariants({ variant: "ghost" })}><T>Docs</T></Link>
        <a href="https://github.com/rus-inozemtsev/ln1" className={buttonVariants({ variant: "ghost" })}>GitHub</a>
      </div>
    </main>
  );
}
