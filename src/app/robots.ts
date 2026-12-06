import type { MetadataRoute } from "next";
import { isProductionShop } from "@/lib/go-live";
import { buildRobots } from "@/lib/seo/robots";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(isProductionShop());
}
