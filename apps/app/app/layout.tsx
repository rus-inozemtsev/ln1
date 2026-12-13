import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { CookieConsent } from "@/components/cookie-consent";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getLocale } from "@/lib/get-locale";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "LN1 - Issue Tracker For AI Era";
const description =
  "Issue tracker for the AI era: your team and your agents work on the same issues.";

export const metadata: Metadata = {
  metadataBase: new URL("https://ln1.one"),
  title,
  description,
  appleWebApp: { title: "LN1", statusBarStyle: "default" },
  // Link previews in Telegram, Slack and the like.
  openGraph: {
    type: "website",
    siteName: "LN1",
    title,
    description,
    url: "/",
    images: ["/icon-512.png"],
  },
  twitter: { card: "summary", title, description, images: ["/icon-512.png"] },
};

export const viewport: Viewport = { themeColor: "#fafaf9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      lang="en"
    >
      <body className="flex min-h-full flex-col">
        {/* Reading the cookie makes pages dynamic, so the locale is right in the first HTML. */}
        <Suspense>
          <LocaleProvider>
            <TooltipProvider>{children}</TooltipProvider>
            <CookieConsent />
          </LocaleProvider>
        </Suspense>
      </body>
    </html>
  );
}

async function LocaleProvider({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale={await getLocale()}>{children}</I18nProvider>;
}
