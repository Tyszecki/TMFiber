-- Accounts: rate limiting, cart sync, claiming guest orders.

-- ---------------------------------------------------------------------------
-- Rate limiting (login, wholesale form, withdrawal form). Service role only.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

alter table public.rate_limits enable row level security;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Registers one attempt for `p_key`; returns true while the number of attempts in the
-- current window is within `p_max`.
create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into current_hits;
  return current_hits <= p_max;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Cart synced with the account (product ids and quantities only – never prices).
-- ---------------------------------------------------------------------------
create table public.carts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  lines jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array'),
  updated_at timestamptz not null default now()
);

create trigger carts_set_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

alter table public.carts enable row level security;

create policy "carts: owner full access"
  on public.carts for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.carts to authenticated;
grant select, insert, update, delete on public.carts to service_role;

-- ---------------------------------------------------------------------------
-- Guest orders placed with the same, confirmed e-mail are attached to the account.
-- ---------------------------------------------------------------------------
create or replace function public.claim_guest_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  confirmed_email text;
  claimed integer;
begin
  select u.email into confirmed_email
  from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
  if confirmed_email is null then
    return 0;
  end if;

  update public.orders
  set user_id = (select auth.uid())
  where user_id is null and lower(email) = lower(confirmed_email);
  get diagnostics claimed = row_count;
  return claimed;
end;
$$;

revoke all on function public.claim_guest_orders() from public;
grant execute on function public.claim_guest_orders() to authenticated, service_role;
