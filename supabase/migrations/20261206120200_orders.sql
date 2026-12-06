-- Orders, items, status history, supplier batches, RFQs, withdrawals, Stripe events.
-- Orders are created and modified by the server (service role) only; customers can read their own.

create sequence public.order_number_seq;

create or replace function public.next_order_number()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'ZS-' || to_char(now() at time zone 'Europe/Warsaw', 'YYYY') || '-'
    || lpad(nextval('public.order_number_seq')::text, 6, '0');
$$;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default public.next_order_number(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  phone text,
  locale public.app_locale not null default 'pl',
  customer_type public.customer_type not null,
  company_name text,
  vat_id text,
  vat_id_valid boolean,
  vies_request_id text,
  billing_address jsonb not null,
  shipping_address jsonb not null,
  shipping_country public.country_code not null,
  shipping_zone text,
  currency public.currency_code not null,
  subtotal_net integer not null check (subtotal_net >= 0),
  shipping_net integer not null default 0 check (shipping_net >= 0),
  vat_total integer not null check (vat_total >= 0),
  total_gross integer not null check (total_gross >= 0),
  vat_scheme public.vat_scheme not null,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  status public.order_status not null default 'awaiting_payment',
  estimated_ship_from date,
  estimated_ship_to date,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  amount_refunded integer not null default 0 check (amount_refunded >= 0),
  carrier text,
  tracking_number text,
  tracking_url text,
  invoice_number text,
  invoice_url text,
  invoice_error text,
  proforma_path text,
  end_user_statement jsonb,
  terms_version text,
  consents jsonb not null default '{}'::jsonb,
  -- reasons for manual verification, e.g. [{"code": "vies_unavailable", "at": "..."}]
  flags jsonb not null default '[]'::jsonb check (jsonb_typeof(flags) = 'array'),
  admin_notes text,
  paid_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_user_id_idx on public.orders (user_id);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_email_idx on public.orders (lower(email));

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  sku text not null,
  name_snapshot text not null,
  qty integer not null check (qty > 0),
  unit_net integer not null check (unit_net >= 0),
  vat_rate numeric(5, 2) not null check (vat_rate >= 0),
  line_net integer not null,
  line_vat integer not null,
  line_gross integer not null,
  created_at timestamptz not null default now()
);

create index order_items_order_id_idx on public.order_items (order_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text,
  actor_id uuid references auth.users (id) on delete set null,
  customer_notified boolean not null default false,
  created_at timestamptz not null default now()
);

create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- Every status change is recorded automatically. Callers can pass a note,
-- the acting user and whether the customer was notified via transaction-local settings
-- (see set_order_status()).
create or replace function public.record_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, note, actor_id, customer_notified)
    values (
      new.id,
      case when tg_op = 'UPDATE' then old.status end,
      new.status,
      nullif(current_setting('app.status_note', true), ''),
      coalesce(nullif(current_setting('app.status_actor', true), '')::uuid, (select auth.uid())),
      coalesce(nullif(current_setting('app.status_notified', true), '')::boolean, false)
    );
  end if;
  return new;
end;
$$;

create trigger orders_record_status
  after insert or update of status on public.orders
  for each row execute function public.record_order_status_change();

-- Change an order's status with history metadata in one call (server / admin use).
create or replace function public.set_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null,
  p_customer_notified boolean default false,
  p_actor_id uuid default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.orders;
  jwt_claims jsonb := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
begin
  -- Note: inside SECURITY DEFINER current_user is the function owner, so the caller is
  -- identified by the request JWT (PostgREST) or, for direct DB sessions, by session_user.
  if not (
    (select public.is_admin())
    or (jwt_claims ->> 'role') = 'service_role'
    or (jwt_claims is null and session_user in ('postgres', 'supabase_admin'))
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  perform set_config('app.status_note', coalesce(p_note, ''), true);
  perform set_config('app.status_notified', p_customer_notified::text, true);
  perform set_config('app.status_actor', coalesce(p_actor_id::text, ''), true);

  update public.orders set status = p_status where id = p_order_id returning * into result;
  if result.id is null then
    raise exception 'order % not found', p_order_id using errcode = 'P0002';
  end if;
  return result;
end;
$$;

revoke all on function public.set_order_status(uuid, public.order_status, text, boolean, uuid) from public;
grant execute on function public.set_order_status(uuid, public.order_status, text, boolean, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Supplier batches (weekly bulk orders from the supplier)
-- ---------------------------------------------------------------------------
create sequence public.supplier_batch_number_seq;

create table public.supplier_batches (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default (
    'PB-' || to_char(now() at time zone 'Europe/Warsaw', 'YYYY') || '-'
      || lpad(nextval('public.supplier_batch_number_seq')::text, 4, '0')
  ),
  status public.supplier_batch_status not null default 'draft',
  notes text,
  ordered_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger supplier_batches_set_updated_at
  before update on public.supplier_batches
  for each row execute function public.set_updated_at();

create table public.supplier_batch_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.supplier_batches (id) on delete cascade,
  order_item_id uuid not null unique references public.order_items (id) on delete cascade,
  notes text,
  created_at timestamptz not null default now()
);

create index supplier_batch_items_batch_idx on public.supplier_batch_items (batch_id);

-- ---------------------------------------------------------------------------
-- Wholesale enquiries (RFQ)
-- ---------------------------------------------------------------------------
create table public.rfq_requests (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  country public.country_code not null,
  vat_id text,
  -- [{"product_id": "...", "sku": "...", "qty": 10, "note": "..."}]
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  end_user text,
  intended_use text,
  message text,
  locale public.app_locale not null default 'pl',
  status public.rfq_status not null default 'new',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index rfq_requests_status_idx on public.rfq_requests (status, created_at desc);

create trigger rfq_requests_set_updated_at
  before update on public.rfq_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Withdrawals from contract (Directive (EU) 2023/2673)
-- ---------------------------------------------------------------------------
create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  email text not null,
  -- [{"order_item_id": "...", "sku": "...", "name": "...", "qty": 1}]
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  statement_text text,
  submitted_at timestamptz not null default now(),
  confirmation_sent_at timestamptz,
  status public.withdrawal_status not null default 'received',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index withdrawals_order_idx on public.withdrawals (order_id);

create trigger withdrawals_set_updated_at
  before update on public.withdrawals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Stripe webhook idempotency
-- ---------------------------------------------------------------------------
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
create or replace function public.owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order_id and o.user_id is not null and o.user_id = (select auth.uid())
  );
$$;

revoke all on function public.owns_order(uuid) from public;
grant execute on function public.owns_order(uuid) to authenticated, service_role;

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.supplier_batches enable row level security;
alter table public.supplier_batch_items enable row level security;
alter table public.rfq_requests enable row level security;
alter table public.withdrawals enable row level security;
alter table public.stripe_events enable row level security;

create policy "orders: owner can read"
  on public.orders for select to authenticated
  using (user_id is not null and user_id = (select auth.uid()));
create policy "orders: admin full access"
  on public.orders for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "order_items: owner can read"
  on public.order_items for select to authenticated
  using (public.owns_order(order_id));
create policy "order_items: admin full access"
  on public.order_items for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "order_status_history: owner can read"
  on public.order_status_history for select to authenticated
  using (public.owns_order(order_id));
create policy "order_status_history: admin full access"
  on public.order_status_history for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "supplier_batches: admin full access"
  on public.supplier_batches for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "supplier_batch_items: admin full access"
  on public.supplier_batch_items for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "rfq_requests: admin full access"
  on public.rfq_requests for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "withdrawals: owner can read"
  on public.withdrawals for select to authenticated
  using (public.owns_order(order_id));
create policy "withdrawals: admin full access"
  on public.withdrawals for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- stripe_events: no policies -> only the service role (bypasses RLS) can access it.

-- Customers never write orders directly; the server uses the service role.
revoke insert, update, delete on public.orders, public.order_items, public.order_status_history,
  public.withdrawals, public.rfq_requests, public.stripe_events from anon;
revoke all on public.stripe_events from anon, authenticated;
