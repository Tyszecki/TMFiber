import { ComingSoon, comingSoonMetadata } from "@/components/layout/coming-soon";

export const generateMetadata = comingSoonMetadata("wholesale");

export default function Page() {
  return <ComingSoon page="wholesale" />;
}
