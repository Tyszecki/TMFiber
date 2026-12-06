import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import type { Enums } from "@/lib/supabase/database.types";

const TONE: Partial<Record<Enums<"order_status">, "in-stock" | "preorder" | "business" | "neutral">> = {
  paid: "in-stock",
  delivered: "in-stock",
  shipped: "in-stock",
  awaiting_payment: "preorder",
  verification_hold: "preorder",
};

export async function OrderStatusBadge({ status }: { status: Enums<"order_status"> }) {
  const t = await getTranslations("OrderStatus");
  return <Badge tone={TONE[status] ?? "neutral"}>{t(status)}</Badge>;
}
