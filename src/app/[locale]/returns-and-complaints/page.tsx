import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("returns");

export default function Page() {
  return <ComingSoon page="returns" />;
}
