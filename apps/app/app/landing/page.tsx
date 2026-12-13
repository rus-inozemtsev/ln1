import Link from "next/link";
import { CheckIcon, MenuIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { PostList } from "@/components/post-list";
import { getPosts } from "@/lib/blog";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Inner dividers only (3 columns from sm, 2 below): each cell draws its right (before) and bottom (after) line, each with its own neon glint running along it.
const features = [
  ["Workspaces", "One place for all of your company's work", "before:via-rose-400 after:via-orange-400"],
  ["Teams", "Each team with its own statuses and board", "before:via-orange-400 after:via-amber-400"],
  ["Issues", "A list and a kanban board of tasks", "before:via-amber-400 after:via-pink-400"],
  ["Documents", "Specs and notes right next to the issues", "before:via-lime-400 after:via-yellow-400"],
  ["Image annotations", "Mark up screenshots right in the issue", "before:via-pink-400 after:via-rose-400"],
  ["MCP", "Claude and other agents work with your issues", "before:via-fuchsia-400 after:via-lime-400"],
  ["Telegram & Slack", "Issue updates in your team chat", "before:via-yellow-400 after:via-fuchsia-400"],
  ["AI agent", "Picks up issues and does them on its own", "before:via-orange-400 after:via-fuchsia-400"],
  ["BYOT", "Bring your own AI provider token", "before:via-rose-400 after:via-amber-400"],
];

const comingSoon = ["AI agent", "BYOT"];

const line =
  "before:absolute before:inset-y-0 before:right-0 before:w-px before:bg-linear-to-b before:bg-size-[100%_400%] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-linear-to-r after:bg-size-[400%_100%] before:bg-stone-300/50 after:bg-stone-300/50 before:from-transparent before:from-45% before:to-transparent before:to-55% after:from-transparent after:from-45% after:to-transparent after:to-55% motion-safe:before:animate-border-glint motion-safe:after:animate-border-glint before:[animation-delay:var(--delay)] after:[animation-delay:calc(var(--delay)-2.5s)]";

// Which inner lines a cell draws: no right line at a row's end, no bottom line in the last row.
function dividers(i: number) {
  const n = features.length;
  const lastRow = (cols: number) => i >= n - (n % cols || cols);
  return cn(
    i % 2 === 1 || i === n - 1 ? "before:hidden" : "before:block",
    lastRow(2) ? "after:hidden" : "after:block",
    i % 3 === 2 || i === n - 1 ? "sm:before:hidden" : "sm:before:block",
    lastRow(3) ? "sm:after:hidden" : "sm:after:block",
  );
}

const unlimited = ["Unlimited workspaces", "Unlimited teams", "Unlimited issues", "Unlimited documents"];

const plans = [
  { name: "Cloud", price: "$5", period: "/month", note: "We host it, you just work", perks: [...unlimited, "5 GB storage"], cta: "Get started", href: "/signup" },
  { name: "Enterprise", price: "$20", period: "/month", note: "Everything in Cloud, with more room and help", perks: [...unlimited, "80 GB storage", "Priority support in Telegram"], cta: "Get started", href: "/signup", featured: true },
  { name: "Self-hosted", price: "Free", note: "Everything in Cloud, on your own servers", perks: [...unlimited, "Storage limited only by your server", "Community support"], cta: "Get the code", href: "https://github.com/rus-inozemtsev/ln1" },
];

const links = (
  <>
    <Link href="/docs" className={buttonVariants({ variant: "ghost" })}><T>Docs</T></Link>
    <Link href="/blog" className={buttonVariants({ variant: "ghost" })}><T>Blog</T></Link>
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
        <nav className="hidden items-center gap-2 sm:flex">
          <a href="/#pricing" className={buttonVariants({ variant: "ghost" })}><T>Pricing</T></a>
          {links}
        </nav>
        <Sheet>
          <SheetTrigger className={buttonVariants({ variant: "ghost", size: "icon", className: "sm:hidden" })} aria-label="Menu">
            <MenuIcon />
          </SheetTrigger>
          <SheetContent className="p-6">
            <SheetTitle>LN1</SheetTitle>
            <nav className="flex flex-col gap-2">
              {/* An in-page anchor doesn't unmount the page, so close the sheet by hand. */}
              <SheetClose nativeButton={false} render={<a href="/#pricing" />} className={buttonVariants({ variant: "ghost" })}>
                <T>Pricing</T>
              </SheetClose>
              {links}
            </nav>
          </SheetContent>
        </Sheet>
      </header>
      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center gap-8 px-6 pt-16 text-center">
          <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-stone-900 sm:text-4xl">
            <T>Issue tracker for the AI era: your team and your agents work on the same issues.</T>
          </h1>
          <ul className="grid w-full grid-cols-2 sm:grid-cols-3">
            {features.map(([feature, description, colors], i) => (
              <li
                key={feature}
                className={cn("relative flex flex-col gap-1 p-4 text-left", line, colors, dividers(i))}
                style={{ "--delay": `-${i * 1.7}s` } as React.CSSProperties}
              >
                <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-stone-800">
                  <T>{feature}</T>
                  {comingSoon.includes(feature) && (
                    <span className="rounded-full bg-amber-100 px-2 text-xs text-amber-800"><T>Coming soon</T></span>
                  )}
                </span>
                <span className="text-xs text-stone-500"><T>{description}</T></span>
              </li>
            ))}
          </ul>
        </div>
        <section id="pricing" className="mx-auto flex w-full max-w-4xl scroll-mt-4 flex-col items-center gap-8 px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl"><T>Pricing</T></h2>
          <div className="grid w-full gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <Card key={plan.name} className={cn("bg-stone-50/70 text-left", plan.featured && "ring-2 ring-orange-300")}>
                <CardHeader>
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  <CardDescription><T>{plan.note}</T></CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <p className="text-3xl font-semibold text-stone-900">
                    <T>{plan.price}</T>
                    {plan.period && <span className="text-sm font-normal text-stone-500"><T>{plan.period}</T></span>}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2 text-stone-700">
                        <CheckIcon className="size-4 shrink-0 text-orange-500" />
                        <T>{perk}</T>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="border-stone-200 bg-transparent">
                  <a href={plan.href} className={cn(buttonVariants({ variant: plan.featured ? "default" : "outline" }), "w-full")}>
                    <T>{plan.cta}</T>
                  </a>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
        <section className="mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-6 pb-16">
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            <Link href="/blog"><T>Blog</T></Link>
          </h2>
          <PostList posts={getPosts().slice(0, 3)} />
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 p-4 text-sm text-stone-500">
        <span>© LN1</span>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 [&_a]:hover:text-stone-900">
          <a href="/#pricing"><T>Pricing</T></a>
          <Link href="/docs"><T>Docs</T></Link>
          <Link href="/blog"><T>Blog</T></Link>
          <a href="https://github.com/rus-inozemtsev/ln1">GitHub</a>
          <Link href="/signin"><T>Sign in</T></Link>
          <Link href="/signup"><T>Sign up</T></Link>
          <Link href="/docs/privacy"><T>Privacy policy</T></Link>
        </nav>
      </footer>
    </div>
  );
}
