import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("checkout");

export default function Page() {
  return <ComingSoon page="checkout" />;
}
