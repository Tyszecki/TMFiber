import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("shipping");

export default function Page() {
  return <ComingSoon page="shipping" />;
}
