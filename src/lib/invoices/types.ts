import type { OrderWithItems } from "@/lib/email/order-emails";
import type { CompanySettings } from "@/lib/settings/schema";

export type IssuedInvoice = { externalId: string; number: string; url: string | null };

/**
 * Invoicing back-end (Fakturownia by default; inFakt could implement the same interface).
 * KSeF submission is handled by the provider itself (configured in its panel).
 */
export interface InvoiceProvider {
  readonly name: string;
  createInvoice(order: OrderWithItems, company: CompanySettings): Promise<IssuedInvoice>;
}

export class InvoiceError extends Error {
  constructor(
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "InvoiceError";
  }
}
