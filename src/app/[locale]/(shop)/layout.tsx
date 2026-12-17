import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { Tracker } from "@/components/analytics/tracker";
import { VercelAnalytics } from "@/components/analytics/vercel-analytics";
import { gaMeasurementId } from "@/lib/analytics/consent";

const GA_ID = gaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
// Vercel Web Analytics only works on Vercel (script at /_vercel/insights); skip it on other hosts and in e2e.
const ON_VERCEL = process.env.VERCEL === "1";

/** Storefront chrome: header, main content, footer. */
export default function ShopLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <Header />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Footer />
      <Tracker />
      {ON_VERCEL ? <VercelAnalytics /> : null}
      {GA_ID ? <GoogleAnalytics measurementId={GA_ID} /> : null}
    </>
  );
}
