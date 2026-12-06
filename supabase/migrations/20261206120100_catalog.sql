-- Catalog: products, translations, images, documents, prices, price history.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^[A-Z0-9][A-Z0-9-]{1,31}$'),
  type public.product_type not null,
  status public.product_status not null default 'draft',
  length_km numeric(6, 2) check (length_km is null or length_km > 0),
  weight_kg numeric(8, 3) check (weight_kg is null or weight_kg >= 0),
  -- e.g. {"diameter": 276, "height": 147} or {"length": .., "width": .., "height": ..}
  dimensions_mm jsonb,
  -- [{"label": {"pl": "...", "en": "..."}, "value": "..." | {"pl": "...", ...}}]
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  -- {"manufacturer": {"name","address","contact"}, "eu_responsible": {...} | null,
  --  "model_id": "...", "warnings": {"pl": "...", ...}}
  gpsr jsonb not null default '{}'::jsonb check (jsonb_typeof(gpsr) = 'object'),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  allow_preorder boolean not null default true,
  lead_time_override_min_days integer check (lead_time_override_min_days is null or lead_time_override_min_days >= 0),
  lead_time_override_max_days integer check (lead_time_override_max_days is null or lead_time_override_max_days >= 0),
  hs_code text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_lead_time_override_pair check (
    (lead_time_override_min_days is null) = (lead_time_override_max_days is null)
    and (lead_time_override_min_days is null or lead_time_override_min_days <= lead_time_override_max_days)
  )
);

create index products_status_sort_idx on public.products (status, sort_order);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_translations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  locale public.app_locale not null,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_description text,
  description_md text,
  in_the_box text,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, locale),
  unique (locale, slug)
);

create trigger product_translations_set_updated_at
  before update on public.product_translations
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, position);

create table public.product_documents (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  kind public.document_kind not null,
  -- null = applies to all languages
  locale public.app_locale,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create index product_documents_product_idx on public.product_documents (product_id);

create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  currency public.currency_code not null,
  min_qty integer not null default 1 check (min_qty >= 1),
  unit_net integer not null check (unit_net >= 0),
  compare_at_net integer check (compare_at_net is null or compare_at_net >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, currency, min_qty)
);

create trigger product_prices_set_updated_at
  before update on public.product_prices
  for each row execute function public.set_updated_at();

-- Every price change is logged, so the lowest price of the last 30 days can be
-- shown next to a discounted price (Omnibus directive).
create table public.price_history (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  currency public.currency_code not null,
  min_qty integer not null default 1,
  unit_net integer not null,
  valid_from timestamptz not null default now()
);

create index price_history_lookup_idx on public.price_history (product_id, currency, min_qty, valid_from desc);

create or replace function public.log_price_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.unit_net is distinct from old.unit_net then
    insert into public.price_history (product_id, currency, min_qty, unit_net)
    values (new.product_id, new.currency, new.min_qty, new.unit_net);
  end if;
  return new;
end;
$$;

create trigger product_prices_log_change
  after insert or update of unit_net on public.product_prices
  for each row execute function public.log_price_change();

-- Omnibus: lowest net unit price (single-unit tier) applied during the 30 days
-- before the current price took effect. The current price itself is excluded.
-- Returns null when there is no earlier price.
create or replace function public.lowest_price_30d(p_product_id uuid, p_currency public.currency_code)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with history as (
    select id, unit_net, valid_from from public.price_history
    where product_id = p_product_id and currency = p_currency and min_qty = 1
  ),
  current_price as (
    select id, valid_from from history order by valid_from desc, id desc limit 1
  ),
  window_prices as (
    -- price that was valid when the 30-day window started
    (select h.unit_net from history h, current_price c
      where h.id <> c.id and h.valid_from <= c.valid_from - interval '30 days'
      order by h.valid_from desc, h.id desc limit 1)
    union all
    -- prices introduced during the window, before the current one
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

revoke all on function public.lowest_price_30d(uuid, public.currency_code) from public;
grant execute on function public.lowest_price_30d(uuid, public.currency_code) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RLS: public can read active catalog only; admin full access.
-- ---------------------------------------------------------------------------
create or replace function public.is_product_public(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.products where id = p_product_id and status = 'active');
$$;

revoke all on function public.is_product_public(uuid) from public;
grant execute on function public.is_product_public(uuid) to anon, authenticated, service_role;

alter table public.products enable row level security;
alter table public.product_translations enable row level security;
alter table public.product_images enable row level security;
alter table public.product_documents enable row level security;
alter table public.product_prices enable row level security;
alter table public.price_history enable row level security;

create policy "products: public read active"
  on public.products for select to anon, authenticated
  using (status = 'active');
create policy "products: admin full access"
  on public.products for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_translations: public read active"
  on public.product_translations for select to anon, authenticated
  using (public.is_product_public(product_id));
create policy "product_translations: admin full access"
  on public.product_translations for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_images: public read active"
  on public.product_images for select to anon, authenticated
  using (public.is_product_public(product_id));
create policy "product_images: admin full access"
  on public.product_images for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_documents: public read active"
  on public.product_documents for select to anon, authenticated
  using (public.is_product_public(product_id));
create policy "product_documents: admin full access"
  on public.product_documents for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "product_prices: public read active"
  on public.product_prices for select to anon, authenticated
  using (public.is_product_public(product_id));
create policy "product_prices: admin full access"
  on public.product_prices for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "price_history: admin read"
  on public.price_history for select to authenticated
  using ((select public.is_admin()));
revoke insert, update, delete on public.price_history from anon, authenticated;
