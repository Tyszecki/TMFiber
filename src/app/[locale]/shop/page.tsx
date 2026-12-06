import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("shop");

export default function Page() {
  return <ComingSoon page="shop" />;
}
