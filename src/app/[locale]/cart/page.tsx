import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("cart");

export default function Page() {
  return <ComingSoon page="cart" />;
}
