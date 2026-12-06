import { LegalPage, legalMetadata } from "@/components/layout/legal-page";

export const generateMetadata = legalMetadata("privacy");

export default function Page() {
  return <LegalPage name="privacy" />;
}
