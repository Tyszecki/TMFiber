-- Purchase costs and margins (admin panel → "Ceny i marże").
-- Purchase prices are confidential: the table is closed to browsers (anon, customers and even admins
-- through the API); only the server reads and writes it with the service role.
-- The actual supplier prices are NOT part of this public repository – the owner enters them in the panel.

create table public.product_costs (
  product_id uuid primary key references public.products (id) on delete cascade,
  -- supplier price per unit in US cents (EXW)
  purchase_usd integer check (purchase_usd is null or purchase_usd >= 0),
  -- extra cost per unit in grosze (transport, customs, packaging); added to the purchase price
  extra_cost_pln integer not null default 0 check (extra_cost_pln >= 0),
  updated_at timestamptz not null default now()
);

create trigger product_costs_set_updated_at
  before update on public.product_costs
  for each row execute function public.set_updated_at();

alter table public.product_costs enable row level security;

grant select, insert, update, delete on public.product_costs to service_role;

-- Exchange rates used to convert purchase prices (not public).
insert into public.settings (key, value, is_public, description) values
(
  'exchange_rates',
  '{"USD_PLN": null, "EUR_PLN": null, "date": null, "source": null}'::jsonb,
  false,
  'PLN per USD / EUR for purchase costs and margins (admin only). Filled from NBP table A or typed in.'
)
on conflict (key) do nothing;
