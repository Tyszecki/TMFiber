import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("withdrawal");

export default function Page() {
  return <ComingSoon page="withdrawal" />;
}
