-- Admin panel: cookie-less site statistics and a database guard that always keeps one admin.

-- ---------------------------------------------------------------------------
-- Site statistics. No cookies, no IP addresses: `visitor` is a hash of
-- (IP, browser, day, server secret) computed on the server, so a visitor can be
-- counted once per day but cannot be recognised on another day or identified.
-- Written only by the server (service role) from /api/t.
-- ---------------------------------------------------------------------------
create table public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'click', 'event')),
  -- click: link target or button label; event: add_to_cart, rfq_submit, ...; pageview: null
  name text check (char_length(name) <= 200),
  -- internal route template, e.g. "/product/[slug]" (same for every language)
  route text not null check (char_length(route) <= 200),
  path text not null check (char_length(path) <= 300),
  locale text check (char_length(locale) <= 5),
  product_slug text check (char_length(product_slug) <= 120),
  referrer_host text check (char_length(referrer_host) <= 120),
  utm_source text check (char_length(utm_source) <= 80),
  utm_medium text check (char_length(utm_medium) <= 80),
  utm_campaign text check (char_length(utm_campaign) <= 80),
  country text check (country ~ '^[A-Z]{2}$'),
  device text not null default 'desktop' check (device in ('mobile', 'tablet', 'desktop')),
  visitor text not null check (char_length(visitor) <= 32)
);

create index analytics_events_created_at_idx on public.analytics_events (created_at);

alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from anon, authenticated;
grant select, insert, delete on public.analytics_events to service_role;

-- Summary for the admin dashboard (one round trip). Days are counted in the shop's time zone.
create or replace function public.analytics_summary(p_from timestamptz, p_to timestamptz, p_tz text default 'Europe/Warsaw')
returns jsonb
language sql
stable
set search_path = ''
as $$
  with e as (
    select * from public.analytics_events where created_at >= p_from and created_at < p_to
  ),
  pv as (select * from e where kind = 'pageview')
  select jsonb_build_object(
    'totals', (select jsonb_build_object(
      'pageviews', count(*) filter (where kind = 'pageview'),
      'visitors', count(distinct visitor),
      'product_views', count(*) filter (where kind = 'pageview' and product_slug is not null),
      'clicks', count(*) filter (where kind = 'click')
    ) from e),
    'daily', coalesce((select jsonb_agg(d order by d.day) from (
      select (created_at at time zone p_tz)::date as day, count(*) as pageviews, count(distinct visitor) as visitors
      from pv group by 1
    ) d), '[]'::jsonb),
    'routes', coalesce((select jsonb_agg(r order by r.pageviews desc) from (
      select route, count(*) as pageviews, count(distinct visitor) as visitors
      from pv group by route order by 2 desc limit 30
    ) r), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(p order by p.views desc) from (
      select product_slug as slug, count(*) as views, count(distinct visitor) as visitors
      from pv where product_slug is not null group by 1 order by 2 desc limit 50
    ) p), '[]'::jsonb),
    'product_events', coalesce((select jsonb_agg(p) from (
      select product_slug as slug, name, count(*) as n
      from e where kind = 'event' and product_slug is not null group by 1, 2
    ) p), '[]'::jsonb),
    'referrers', coalesce((select jsonb_agg(r order by r.visitors desc) from (
      select coalesce(referrer_host, '') as host, count(distinct visitor) as visitors
      from pv group by 1 order by 2 desc limit 20
    ) r), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(c order by c.visitors desc) from (
      select utm_source as source, coalesce(utm_medium, '') as medium, coalesce(utm_campaign, '') as campaign, count(distinct visitor) as visitors
      from pv where utm_source is not null group by 1, 2, 3 order by 4 desc limit 20
    ) c), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(c order by c.visitors desc) from (
      select coalesce(country, '') as country, count(distinct visitor) as visitors from pv group by 1 order by 2 desc limit 20
    ) c), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(d order by d.visitors desc) from (
      select device, count(distinct visitor) as visitors from pv group by 1
    ) d), '[]'::jsonb),
    'locales', coalesce((select jsonb_agg(l order by l.visitors desc) from (
      select coalesce(locale, '') as locale, count(distinct visitor) as visitors from pv group by 1
    ) l), '[]'::jsonb),
    'clicks', coalesce((select jsonb_agg(c order by c.n desc) from (
      select name, count(*) as n, count(distinct visitor) as visitors
      from e where kind = 'click' and name is not null group by 1 order by 2 desc limit 30
    ) c), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(v order by v.n desc) from (
      select name, count(*) as n, count(distinct visitor) as visitors
      from e where kind = 'event' and name is not null group by 1
    ) v), '[]'::jsonb)
  );
$$;

revoke all on function public.analytics_summary(timestamptz, timestamptz, text) from public;
grant execute on function public.analytics_summary(timestamptz, timestamptz, text) to service_role;

-- Statistics older than 13 months are removed (called now and then by the tracking endpoint).
create or replace function public.analytics_prune()
returns void
language sql
set search_path = ''
as $$
  delete from public.analytics_events where created_at < now() - interval '13 months';
$$;

revoke all on function public.analytics_prune() from public;
grant execute on function public.analytics_prune() to service_role;

-- ---------------------------------------------------------------------------
-- The shop always keeps at least one admin (also protects against two admins
-- removing each other at the same moment).
-- ---------------------------------------------------------------------------
create or replace function public.keep_one_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'admin' and new.role is distinct from 'admin' then
    perform pg_advisory_xact_lock(hashtext('public.keep_one_admin'));
    if not exists (select 1 from public.profiles where role = 'admin' and id <> old.id) then
      raise exception 'cannot remove the last admin' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_keep_one_admin
  before update of role on public.profiles
  for each row execute function public.keep_one_admin();
