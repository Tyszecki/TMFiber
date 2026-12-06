import "server-only";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { DEFAULT_PUBLIC_SETTINGS, parsePublicSettings, type PublicSettings } from "@/lib/settings/schema";
import type { BankAccount } from "@/lib/email/order-emails";

export type PrivateSettings = {
  bankAccounts: { PLN: BankAccount | null; EUR: BankAccount | null };
  notificationEmails: { orders: string[]; verification: string[]; rfq: string[]; withdrawals: string[] };
};

function asBank(v: unknown): BankAccount | null {
  if (!v || typeof v !== "object") return null;
  const b = v as Record<string, unknown>;
  return typeof b.holder === "string" && typeof b.iban === "string" && b.iban.trim()
    ? { holder: b.holder, iban: b.iban, bank_name: (b.bank_name as string) || undefined, swift: (b.swift as string) || undefined }
    : null;
}

const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.includes("@")) : []);

/** All settings (public + private), uncached – for checkout, webhooks and the admin panel. */
export async function loadAllSettings(): Promise<{ public: PublicSettings; private: PrivateSettings }> {
  // No database configured (e.g. a build without secrets): defaults = sales off, shop not ready.
  if (!isAdminConfigured()) {
    return {
      public: DEFAULT_PUBLIC_SETTINGS,
      private: { bankAccounts: { PLN: null, EUR: null }, notificationEmails: { orders: [], verification: [], rfq: [], withdrawals: [] } },
    };
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("settings").select("key, value, is_public");
  if (error) throw new Error(`Failed to load settings: ${error.message}`);
  const raw = Object.fromEntries(data.map((r) => [r.key, r.value])) as Record<string, unknown>;
  const banks = (raw.bank_accounts ?? {}) as Record<string, unknown>;
  const notif = (raw.notification_emails ?? {}) as Record<string, unknown>;
  return {
    public: parsePublicSettings(data.filter((r) => r.is_public)),
    private: {
      bankAccounts: { PLN: asBank(banks.PLN), EUR: asBank(banks.EUR) },
      notificationEmails: {
        orders: list(notif.orders),
        verification: list(notif.verification),
        rfq: list(notif.rfq),
        withdrawals: list(notif.withdrawals),
      },
    },
  };
}
