import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("about");

export default function Page() {
  return <ComingSoon page="about" />;
}
