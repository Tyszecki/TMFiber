-- Storage buckets and default settings.

-- ---------------------------------------------------------------------------
-- Storage buckets
-- product-images, product-documents: public read; admin write.
-- invoices, proformas: private; served to customers through signed URLs created by the server.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('product-documents', 'product-documents', true, 20971520, array['application/pdf']),
  ('invoices', 'invoices', false, 10485760, array['application/pdf']),
  ('proformas', 'proformas', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create policy "storage: public read of catalog files"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('product-images', 'product-documents'));

create policy "storage: admin manages catalog files"
  on storage.objects for all to authenticated
  using (bucket_id in ('product-images', 'product-documents') and (select public.is_admin()))
  with check (bucket_id in ('product-images', 'product-documents') and (select public.is_admin()));

create policy "storage: admin reads invoices and proformas"
  on storage.objects for select to authenticated
  using (bucket_id in ('invoices', 'proformas') and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Default settings. Values marked TODO must be filled in by the owner in the admin panel
-- before go-live (see docs/TODO-wlasciciel.md). "on conflict do nothing" keeps edits.
-- ---------------------------------------------------------------------------
insert into public.settings (key, value, is_public, description) values
(
  'company',
  '{
    "brand_name": "TMfiber",
    "legal_name": "TMfiber",
    "address": null,
    "vat_id": null,
    "email": null,
    "phones": ["+48 691 109 100", "+48 514 259 564"]
  }'::jsonb,
  true,
  'Seller details shown in the footer, documents and e-mails. TODO: address, vat_id, email.'
),
(
  'eu_responsible_person',
  'null'::jsonb,
  true,
  'GPSR: economic operator responsible in the EU (importer). TODO: {"name","address","contact"}.'
),
(
  'return_address',
  'null'::jsonb,
  true,
  'Address for returned goods after withdrawal. TODO.'
),
(
  'bank_accounts',
  '{"PLN": null, "EUR": null}'::jsonb,
  false,
  'Bank accounts for proforma invoices. TODO: {"holder","iban","bank_name","swift"} per currency.'
),
(
  'lead_time_days',
  '{"min": 21, "max": 28}'::jsonb,
  true,
  'Days from payment to dispatch for pre-order items.'
),
(
  'allowed_countries',
  '["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","UA","AL","CA","IS","ME","MK","NO","TR","GB","US"]'::jsonb,
  true,
  'Shipping destinations: EU-27, Ukraine, non-EU NATO members. RU and BY are blocked in code.'
),
(
  'shipping',
  '{
    "zones": {
      "PL": ["PL"],
      "EU1": ["DE","CZ","SK","LT","LV","EE","AT","HU","DK","NL","BE","LU","SI"],
      "EU2": ["FR","IT","ES","PT","IE","SE","FI","GR","HR","RO","BG","CY","MT"],
      "UA": ["UA"],
      "INT": ["AL","CA","IS","ME","MK","NO","TR","GB","US"]
    },
    "rates": null,
    "free_shipping_threshold_net": null,
    "is_test_data": false
  }'::jsonb,
  true,
  'Shipping zones and weight-based rates. TODO: rates {"ZONE": [{"max_weight_kg": n, "net": {"PLN": n, "EUR": n}}]}.'
),
(
  'vat',
  '{
    "domestic_rate": 23,
    "standard_rates": {
      "AT": 20, "BE": 21, "BG": 20, "HR": 25, "CY": 19, "CZ": 21, "DK": 25, "EE": 24, "FI": 25.5,
      "FR": 20, "DE": 19, "GR": 24, "HU": 27, "IE": 23, "IT": 22, "LV": 21, "LT": 21, "LU": 17,
      "MT": 18, "NL": 21, "PL": 23, "PT": 23, "RO": 21, "SK": 23, "SI": 22, "ES": 21, "SE": 25
    },
    "source": "European Commission, Your Europe – VAT rates (page last checked by EC 2026-07-13)",
    "needs_accountant_review": true
  }'::jsonb,
  true,
  'VAT standard rates per EU country (for OSS). To be verified with the accountant.'
),
(
  'oss_enabled',
  'false'::jsonb,
  true,
  'When true, EU consumers are charged their country''s VAT (OSS). Otherwise Polish VAT.'
),
(
  'thresholds',
  '{"end_user_statement_net": {"PLN": null, "EUR": null}, "new_customer_max_qty": null}'::jsonb,
  true,
  'TODO: business order value requiring an end-user statement; max quantity for a new customer before review.'
),
(
  'legal',
  '{"docs_approved": false, "terms_version": "draft-1"}'::jsonb,
  true,
  'Legal documents approval flag (go-live condition) and current terms version.'
),
(
  'notification_emails',
  '{"orders": [], "verification": [], "rfq": [], "withdrawals": []}'::jsonb,
  false,
  'Admin notification recipients. Empty = ADMIN_NOTIFICATION_EMAIL from the environment.'
)
on conflict (key) do nothing;
