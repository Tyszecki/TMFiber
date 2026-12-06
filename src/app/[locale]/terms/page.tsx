import { LegalPage, legalMetadata } from "@/components/layout/legal-page";

export const generateMetadata = legalMetadata("terms");

export default function Page() {
  return <LegalPage name="terms" />;
}
