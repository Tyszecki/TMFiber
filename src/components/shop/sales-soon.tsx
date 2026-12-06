import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

/** Shown instead of cart / checkout while sales are switched off or go-live conditions are missing. */
export async function SalesSoon() {
  const t = await getTranslations("Checkout");
  const tp = await getTranslations("Product");
  return (
    <div className="rounded border border-warning/60 bg-graphite-800 p-8">
      <h2 className="text-xl">{t("disabledTitle")}</h2>
      <p className="mt-3 max-w-prose text-bone-300">{t("disabledText")}</p>
      <Button asChild className="mt-6">
        <Link href="/wholesale">{tp("askForQuote")}</Link>
      </Button>
    </div>
  );
}
