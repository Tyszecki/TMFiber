-- Core: enums, helpers, profiles, addresses, settings.
-- All money amounts are integers in minor units (grosze / cents).

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'admin');
create type public.customer_type as enum ('consumer', 'business');
create type public.address_kind as enum ('billing', 'shipping');
create type public.product_type as enum ('spool', 'module', 'kit', 'accessory');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.currency_code as enum ('PLN', 'EUR');
create type public.document_kind as enum ('datasheet', 'ce_declaration', 'manual');
create type public.vat_scheme as enum (
  'domestic', 'eu_consumer_pl_vat', 'eu_consumer_oss', 'eu_reverse_charge', 'export_zero'
);
create type public.payment_method as enum ('stripe', 'bank_transfer');
create type public.payment_status as enum (
  'pending', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded'
);
create type public.order_status as enum (
  'awaiting_payment', 'paid', 'verification_hold', 'ordered_from_supplier',
  'in_transit_from_supplier', 'customs', 'ready_to_ship', 'shipped', 'delivered',
  'cancelled', 'withdrawn', 'refunded'
);
create type public.supplier_batch_status as enum ('draft', 'ordered', 'received', 'cancelled');
create type public.rfq_status as enum ('new', 'quoted', 'won', 'lost');
create type public.withdrawal_status as enum ('received', 'goods_received', 'refunded', 'rejected');

-- Supported UI / content locales.
create domain public.app_locale as text
  check (value in ('pl', 'en', 'uk', 'de', 'fr', 'it', 'sv', 'da', 'nb', 'fi'));

-- ISO 3166-1 alpha-2 country code.
create domain public.country_code as text
  check (value ~ '^[A-Z]{2}$');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  email text,
  full_name text,
  phone text,
  preferred_locale public.app_locale not null default 'pl',
  customer_type public.customer_type not null default 'consumer',
  company_name text,
  vat_id text,
  vat_id_verified_at timestamptz,
  anonymized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- True when the current request belongs to an admin.
-- SECURITY DEFINER so it can read profiles without recursing into RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Create a profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_locale text := new.raw_user_meta_data ->> 'locale';
begin
  insert into public.profiles (id, email, full_name, preferred_locale)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when requested_locale in ('pl', 'en', 'uk', 'de', 'fr', 'it', 'sv', 'da', 'nb', 'fi')
        then requested_locale
      else 'pl'
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "profiles: owner can read"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: owner can update"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles: admin full access"
  on public.profiles for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Customers may only change their own contact/company fields.
-- role, email, vat_id_verified_at and anonymized_at are server-managed.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone, preferred_locale, customer_type, company_name, vat_id)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind public.address_kind not null,
  full_name text,
  company_name text,
  street text not null,
  postal_code text not null,
  city text not null,
  region text,
  country_code public.country_code not null,
  phone text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index addresses_user_id_idx on public.addresses (user_id);

create trigger addresses_set_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

alter table public.addresses enable row level security;

create policy "addresses: owner full access"
  on public.addresses for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "addresses: admin full access"
  on public.addresses for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Settings (key -> jsonb). Only rows flagged is_public are readable by everyone.
-- ---------------------------------------------------------------------------
create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

alter table public.settings enable row level security;

create policy "settings: public rows readable"
  on public.settings for select to anon, authenticated
  using (is_public);

create policy "settings: admin full access"
  on public.settings for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Audit log (admin actions). Written by the server with the service role.
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_created_at_idx on public.audit_log (created_at desc);

alter table public.audit_log enable row level security;

create policy "audit_log: admin can read"
  on public.audit_log for select to authenticated
  using ((select public.is_admin()));

revoke insert, update, delete on public.audit_log from anon, authenticated;
