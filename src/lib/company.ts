/**
 * Company details shown in the footer and documents.
 * Stage 1: static placeholders. From stage 2 on these come from `settings.company`.
 * TODO(owner): fill in – see docs/TODO-wlasciciel.md.
 */
export type CompanyInfo = {
  legalName: string | null;
  addressLine: string | null;
  vatId: string | null;
  email: string | null;
  phone: string | null;
};

export const PLACEHOLDER_COMPANY: CompanyInfo = {
  legalName: null,
  addressLine: null,
  vatId: null,
  email: null,
  phone: null,
};
