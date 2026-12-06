import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("cookies");

export default function Page() {
  return <ComingSoon page="cookies" />;
}
