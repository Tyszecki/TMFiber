import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("documents");

export default function Page() {
  return <ComingSoon page="documents" />;
}
