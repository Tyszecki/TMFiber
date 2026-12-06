import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("account");

export default function Page() {
  return <ComingSoon page="account" />;
}
