import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** Header and footer of the public pages: the landing and the blog. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-linear-to-br from-stone-50 via-orange-50/40 to-stone-100">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
