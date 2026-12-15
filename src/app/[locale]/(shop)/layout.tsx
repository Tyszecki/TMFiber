import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { GoogleAnalytics } from "@/components/analytics/google-analytics";
import { Tracker } from "@/components/analytics/tracker";
import { gaMeasurementId } from "@/lib/analytics/consent";

const GA_ID = gaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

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
      {GA_ID ? <GoogleAnalytics measurementId={GA_ID} /> : null}
    </>
  );
}
