import { isProductionShop } from "@/lib/go-live";

/**
 * End-to-end test mode (E2E_TEST_MODE=1). Never active in the production shop.
 * Effects: e-mails go to a local outbox instead of Resend; VAT numbers starting with "E2E" are valid without VIES.
 */
export function isE2EMode(env: Record<string, string | undefined> = process.env) {
  return env.E2E_TEST_MODE === "1" && !isProductionShop(env);
}

/** Outbox folder; the test runner passes an absolute path (the standalone server runs in another folder). */
export const e2eOutboxDir = () => process.env.E2E_OUTBOX_DIR || ".e2e/outbox";
