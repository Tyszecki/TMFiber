import { LegalPage, legalMetadata } from "@/components/layout/legal-page";

export const generateMetadata = legalMetadata("cookies");

export default function Page() {
  return <LegalPage name="cookies" />;
}
