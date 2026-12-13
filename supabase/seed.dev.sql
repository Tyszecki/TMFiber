-- =============================================================================
-- DEVELOPMENT / TEST DATA ONLY. NEVER RUN ON THE PRODUCTION DATABASE.
-- Prices, weights, stock levels and shipping rates below are made up so that a
-- test purchase can be made. Run after migrations and supabase/seed.sql:
--   npx supabase db query --remote -f supabase/seed.dev.sql
-- =============================================================================

-- Activate all seeded products.
update public.products set status = 'active' where status = 'draft';

-- TEST weights (kg): spools grow with length; modules and kits fixed.
update public.products set weight_kg = round((0.8 + length_km * 0.07)::numeric, 3) where type = 'spool';
update public.products set weight_kg = 0.4 where type = 'module';
update public.products set weight_kg = round((1.8 + length_km * 0.07)::numeric, 3) where type = 'kit';

-- TEST stock: two items on stock, one kit without pre-order, one lead time override.
update public.products set stock_qty = 20 where sku = 'SP-25K';
update public.products set stock_qty = 5 where sku = 'MOD-SKY';
update public.products set allow_preorder = false, stock_qty = 0 where sku = 'KIT-35K';
update public.products
  set lead_time_override_min_days = 14, lead_time_override_max_days = 21
  where sku = 'MOD-GND';

-- TEST prices (net, minor units). Tiers: 1+, 10+ (-5%), 50+ (-10%).
with base as (
  select id, sku,
    case
      when type = 'spool' then (400 + length_km * 30)::int * 100
      when sku = 'MOD-SKY' then 1500 * 100
      when sku = 'MOD-GND' then 2200 * 100
      when type = 'kit' then (4100 + length_km * 30)::int * 100
    end as pln
  from public.products
), tiers(min_qty, factor) as (
  values (1, 1.00), (10, 0.95), (50, 0.90)
)
insert into public.product_prices (product_id, currency, min_qty, unit_net)
select b.id, c.currency::public.currency_code, t.min_qty,
  case when c.currency = 'PLN' then round(b.pln * t.factor)::int
       else (round(b.pln / 4.25 * t.factor / 100) * 100)::int end
from base b cross join tiers t cross join (values ('PLN'), ('EUR')) as c(currency)
on conflict (product_id, currency, country, min_qty) do nothing;

-- TEST discount (-10% on all tiers) on SP-30K to exercise "lowest price in 30 days".
update public.product_prices pp set compare_at_net = pp.unit_net,
  unit_net = round(pp.unit_net * 0.9)::int
from public.products p
where p.id = pp.product_id and p.sku = 'SP-30K' and pp.compare_at_net is null;

-- TEST shipping rates (net, minor units) per zone and weight tier.
update public.settings set value = jsonb_set(jsonb_set(value, '{rates}', '{
  "PL":  [{"max_weight_kg": 5, "net": {"PLN": 2500, "EUR": 600}},  {"max_weight_kg": 30, "net": {"PLN": 4900, "EUR": 1200}}],
  "EU1": [{"max_weight_kg": 5, "net": {"PLN": 7900, "EUR": 1900}}, {"max_weight_kg": 30, "net": {"PLN": 14900, "EUR": 3500}}],
  "EU2": [{"max_weight_kg": 5, "net": {"PLN": 9900, "EUR": 2300}}, {"max_weight_kg": 30, "net": {"PLN": 18900, "EUR": 4500}}],
  "UA":  [{"max_weight_kg": 5, "net": {"PLN": 11900, "EUR": 2800}}, {"max_weight_kg": 30, "net": {"PLN": 22900, "EUR": 5400}}],
  "INT": [{"max_weight_kg": 5, "net": {"PLN": 24900, "EUR": 5900}}, {"max_weight_kg": 30, "net": {"PLN": 49900, "EUR": 11900}}]
}'::jsonb), '{is_test_data}', 'true'::jsonb)
where key = 'shipping';

-- TEST thresholds.
update public.settings
  set value = '{"end_user_statement_net": {"PLN": 4000000, "EUR": 1000000}, "new_customer_max_qty": 50}'::jsonb
  where key = 'thresholds';
