/**
 * Company details shown in the footer and documents.
 * Known values are filled in; the rest are placeholders. From stage 2 on these come from `settings.company`.
 * TODO(owner): fill in – see docs/TODO-wlasciciel.md.
 */
export type CompanyInfo = {
  legalName: string | null;
  addressLine: string | null;
  vatId: string | null;
  email: string | null;
  phones: string[];
};

export const PLACEHOLDER_COMPANY: CompanyInfo = {
  legalName: "TMfiber",
  addressLine: null,
  vatId: null,
  email: null,
  phones: ["+48 691 109 100", "+48 514 259 564"],
};
