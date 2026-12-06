import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("contact");

export default function Page() {
  return <ComingSoon page="contact" />;
}
