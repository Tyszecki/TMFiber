-- Country prices: a price row may apply to one delivery country only.
-- country is null  -> base price for the currency (shown on the site, used when no country price exists)
-- country = 'UA'   -> price for deliveries to Ukraine (used in the cart/checkout once the country is known)
-- The currency of an order is still derived from the country (PL -> PLN, everywhere else EUR),
-- so a country price is always stored in that country's order currency.

alter table public.product_prices
  add column country text check (country is null or country ~ '^[A-Z]{2}$');

alter table public.product_prices
  drop constraint product_prices_product_id_currency_min_qty_key;

alter table public.product_prices
  add constraint product_prices_product_currency_country_qty_key
  unique nulls not distinct (product_id, currency, country, min_qty);

alter table public.price_history
  add column country text;

drop index if exists public.price_history_lookup_idx;
create index price_history_lookup_idx on public.price_history (product_id, currency, country, min_qty, valid_from desc);

create or replace function public.log_price_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.unit_net is distinct from old.unit_net then
    insert into public.price_history (product_id, currency, country, min_qty, unit_net)
    values (new.product_id, new.currency, new.country, new.min_qty, new.unit_net);
  end if;
  return new;
end;
$$;

-- Omnibus: only the base price (country is null) is shown publicly next to a discount.
create or replace function public.lowest_price_30d(p_product_id uuid, p_currency public.currency_code)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with history as (
    select id, unit_net, valid_from from public.price_history
    where product_id = p_product_id and currency = p_currency and min_qty = 1 and country is null
  ),
  current_price as (
    select id, valid_from from history order by valid_from desc, id desc limit 1
  ),
  window_prices as (
    (select h.unit_net from history h, current_price c
      where h.id <> c.id and h.valid_from <= c.valid_from - interval '30 days'
      order by h.valid_from desc, h.id desc limit 1)
    union all
    select h.unit_net from history h, current_price c
      where h.id <> c.id
        and h.valid_from > c.valid_from - interval '30 days'
        and (h.valid_from < c.valid_from or (h.valid_from = c.valid_from and h.id < c.id))
  )
  select min(unit_net) from window_prices
  where exists (
    select 1 from public.products p
    where p.id = p_product_id and (p.status = 'active' or (select public.is_admin()))
  );
$$;
