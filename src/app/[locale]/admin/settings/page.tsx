import { connection } from "next/server";
import { ActionForm, inputCls, textareaCls } from "@/components/admin/action-form";
import { AdminPageTitle, Card } from "@/components/admin/admin-shell";
import { saveSettingAction } from "@/lib/admin/actions/settings";
import { adminT } from "@/lib/admin/i18n";
import { formatRateLines } from "@/lib/admin/settings-forms";
import { DEFAULT_ALLOWED_COUNTRIES } from "@/lib/countries";
import { loadAllSettings } from "@/lib/orders/settings.server";

function Field({ name, label, value, type = "text" }: { name: string; label: string; value?: string | number | null; type?: string }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-bone-300">{label}</span>
      <input name={name} type={type} defaultValue={value ?? ""} className={inputCls} />
    </label>
  );
}

const major = (v: number | null | undefined) => (v == null ? "" : (v / 100).toFixed(2));

export default async function AdminSettings() {
  await connection(); // admin data is read at request time only (never during the build)
  const [t, { public: s, private: p }] = await Promise.all([adminT(), loadAllSettings()]);
  const form = (key: string, title: string, children: React.ReactNode, hint?: string) => (
    <Card title={title}>
      {hint ? <p className="mb-3 text-xs text-bone-300">{hint}</p> : null}
      <ActionForm action={saveSettingAction} hidden={{ key }} submitLabel={t("common.save")}>
        <div className="grid gap-3 sm:grid-cols-2">{children}</div>
      </ActionForm>
    </Card>
  );
  const personFields = (v: { name: string; address: string; contact: string } | null) => (
    <>
      <Field name="p_name" label={t("settings.personName")} value={v?.name} />
      <Field name="p_contact" label={t("settings.personContact")} value={v?.contact} />
      <div className="sm:col-span-2"><Field name="p_address" label={t("settings.personAddress")} value={v?.address} /></div>
    </>
  );
  const bankFields = (c: "PLN" | "EUR") => {
    const b = p.bankAccounts[c];
    return (
      <fieldset key={c} className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
        <legend className="tech-label mb-1">{c}</legend>
        <Field name={`${c}_holder`} label={t("settings.holder")} value={b?.holder} />
        <Field name={`${c}_iban`} label="IBAN" value={b?.iban} />
        <Field name={`${c}_bank_name`} label={t("settings.bankName")} value={b?.bank_name} />
        <Field name={`${c}_swift`} label="SWIFT/BIC" value={b?.swift} />
      </fieldset>
    );
  };
  const zones = s.shipping?.zones ?? { PL: ["PL"] };

  return (
    <>
      <AdminPageTitle title={t("settings.title")} />
      <div className="grid gap-6 xl:grid-cols-2">
        {form("sales_enabled", t("settings.sales"), (
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="sales_enabled" defaultChecked={s.salesEnabled} className="accent-sand-400" /> {t("settings.salesLabel")}</label>
        ), t("settings.salesHint"))}
        {form("prices_visible", t("settings.prices"), (
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="prices_visible" defaultChecked={s.pricesVisible} className="accent-sand-400" /> {t("settings.pricesLabel")}</label>
        ), t("settings.pricesHint"))}
        {form("company", t("settings.company"), (
          <>
            <Field name="brand_name" label={t("settings.brandName")} value={s.company.brand_name} />
            <Field name="legal_name" label={t("settings.legalName")} value={s.company.legal_name} />
            <Field name="street" label={t("settings.street")} value={s.company.address?.street} />
            <Field name="postal_code" label={t("settings.postalCode")} value={s.company.address?.postal_code} />
            <Field name="city" label={t("settings.city")} value={s.company.address?.city} />
            <Field name="country" label={t("settings.country")} value={s.company.address?.country ?? "PL"} />
            <Field name="vat_id" label={t("settings.vatId")} value={s.company.vat_id} />
            <Field name="email" label={t("settings.email")} value={s.company.email} type="email" />
            <Field name="complaints_email" label={t("settings.complaintsEmail")} value={s.company.complaints_email} type="email" />
            <label className="text-sm sm:col-span-2"><span className="mb-1 block text-bone-300">{t("settings.phones")}</span>
              <textarea name="phones" rows={2} defaultValue={s.company.phones.join("\n")} className={textareaCls} /></label>
            <Field name="whatsapp" label={t("settings.whatsapp")} value={s.company.whatsapp} type="tel" />
            <Field name="telegram" label={t("settings.telegram")} value={s.company.telegram} type="tel" />
          </>
        ))}
        {form("bank_accounts", t("settings.bankAccounts"), <>{bankFields("PLN")}{bankFields("EUR")}</>)}
        {form("eu_responsible_person", t("settings.euResponsible"), personFields(s.euResponsiblePerson), t("settings.euResponsibleHint"))}
        {form("return_address", t("settings.returnAddress"), personFields(s.returnAddress))}
        {form("lead_time_days", t("settings.leadTime"), (
          <>
            <Field name="min" label={t("settings.leadMin")} value={s.leadTimeDays.min} type="number" />
            <Field name="max" label={t("settings.leadMax")} value={s.leadTimeDays.max} type="number" />
          </>
        ))}
        {form("thresholds", t("settings.thresholds"), (
          <>
            <Field name="end_user_PLN" label={t("settings.endUserPLN")} value={major(s.thresholds?.end_user_statement_net.PLN)} />
            <Field name="end_user_EUR" label={t("settings.endUserEUR")} value={major(s.thresholds?.end_user_statement_net.EUR)} />
            <Field name="new_customer_max_qty" label={t("settings.newCustomerQty")} value={s.thresholds?.new_customer_max_qty} type="number" />
          </>
        ), t("settings.thresholdsHint"))}
        {form("allowed_countries", t("settings.countries"), (
          <div className="grid grid-cols-3 gap-2 text-sm sm:col-span-2 sm:grid-cols-6">
            {[...new Set([...DEFAULT_ALLOWED_COUNTRIES, ...s.allowedCountries])].map((c) => (
              <label key={c} className="flex items-center gap-2 font-mono"><input type="checkbox" name="country" value={c} defaultChecked={s.allowedCountries.includes(c)} className="accent-sand-400" /> {c}</label>
            ))}
            <label className="col-span-3 text-sm sm:col-span-6">
              <span className="mb-1 block text-bone-300">{t("settings.countriesExtra")}</span>
              <input name="country_extra" placeholder="CN, CH" className={inputCls} />
            </label>
          </div>
        ), t("settings.countriesHint"))}
        {form("shipping", t("settings.shipping"), (
          <>
            {Object.entries(zones).map(([zone, countries]) => (
              <fieldset key={zone} className="grid gap-2 sm:col-span-2">
                <input type="hidden" name="zone" value={zone} />
                <legend className="tech-label mb-1">{t("settings.zone")} {zone}</legend>
                <label className="text-sm"><span className="mb-1 block text-bone-300">{t("settings.zoneCountries")}</span>
                  <input name={`countries_${zone}`} defaultValue={countries.join(", ")} className={`${inputCls} font-mono`} /></label>
                <label className="text-sm"><span className="mb-1 block text-bone-300">{t("settings.zoneRates")}</span>
                  <textarea name={`rates_${zone}`} rows={3} defaultValue={formatRateLines(s.shipping?.rates?.[zone])} className={`${textareaCls} font-mono`} /></label>
              </fieldset>
            ))}
            <Field name="free_PLN" label={t("settings.freePLN")} value={major(s.shipping?.free_shipping_threshold_net?.PLN)} />
            <Field name="free_EUR" label={t("settings.freeEUR")} value={major(s.shipping?.free_shipping_threshold_net?.EUR)} />
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="is_test_data" defaultChecked={s.shipping?.is_test_data ?? false} className="accent-sand-400" /> {t("settings.testRates")}</label>
          </>
        ), t("settings.shippingHint"))}
        {form("vat", t("settings.vat"), (
          <>
            <Field name="domestic_rate" label={t("settings.domesticRate")} value={s.vat.domestic_rate} />
            <Field name="source" label={t("settings.source")} value={s.vat.source} />
            <label className="text-sm sm:col-span-2"><span className="mb-1 block text-bone-300">{t("settings.standardRates")}</span>
              <textarea name="standard_rates" rows={8} defaultValue={Object.entries(s.vat.standard_rates).map(([c, r]) => `${c}=${r}`).join("\n")} className={`${textareaCls} font-mono`} /></label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="needs_review" defaultChecked={s.vat.needs_accountant_review ?? true} className="accent-sand-400" /> {t("settings.needsReview")}</label>
          </>
        ), t("settings.vatHint"))}
        {form("oss_enabled", t("settings.oss"), (
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="oss_enabled" defaultChecked={s.ossEnabled} className="accent-sand-400" /> {t("settings.ossLabel")}</label>
        ), t("settings.ossHint"))}
        {form("legal", t("settings.legal"), (
          <>
            <Field name="terms_version" label={t("settings.termsVersion")} value={s.legal.terms_version} />
            <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" name="docs_approved" defaultChecked={s.legal.docs_approved} className="accent-sand-400" /> {t("settings.docsApproved")}</label>
          </>
        ), t("settings.legalHint"))}
        {form("notification_emails", t("settings.notifications"), (
          <>
            <Field name="orders" label={t("settings.notifyOrders")} value={p.notificationEmails.orders.join(", ")} />
            <Field name="verification" label={t("settings.notifyVerification")} value={p.notificationEmails.verification.join(", ")} />
            <Field name="rfq" label={t("settings.notifyRfq")} value={p.notificationEmails.rfq.join(", ")} />
            <Field name="withdrawals" label={t("settings.notifyWithdrawals")} value={p.notificationEmails.withdrawals.join(", ")} />
          </>
        ), t("settings.notificationsHint"))}
      </div>
    </>
  );
}
