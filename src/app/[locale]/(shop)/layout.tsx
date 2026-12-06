import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

/** Storefront chrome: header, main content, footer. */
export default function ShopLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <Header />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
