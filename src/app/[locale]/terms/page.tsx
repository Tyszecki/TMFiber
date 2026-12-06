import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("terms");

export default function Page() {
  return <ComingSoon page="terms" />;
}
