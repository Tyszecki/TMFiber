import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("faq");

export default function Page() {
  return <ComingSoon page="faq" />;
}
