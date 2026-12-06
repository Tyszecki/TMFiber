-- Explicit table/sequence/function privileges for the Supabase API roles.
--
-- Hosted Supabase no longer grants SELECT/INSERT/UPDATE/DELETE on new public tables to
-- anon, authenticated or service_role by default. Row Level Security decides WHICH rows a
-- role sees; these GRANTs decide WHETHER the role may touch the table at all.
-- Keep this file in sync when adding tables (tests/db/rls.test.ts checks the result).

-- ---------------------------------------------------------------------------
-- service_role: server-side jobs (checkout, webhooks, admin actions). Bypasses RLS.
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Public catalog and public settings (RLS: active products / is_public rows only)
-- ---------------------------------------------------------------------------
grant select on
  public.products,
  public.product_translations,
  public.product_images,
  public.product_documents,
  public.product_prices,
  public.settings
to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Signed-in users. RLS limits customers to their own rows; admin policies allow
-- admins (is_admin()) to manage everything below from the admin panel.
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
-- profiles: column-level UPDATE was granted in the core migration (contact fields only).

grant select, insert, update, delete on public.addresses to authenticated;

grant insert, update, delete on
  public.products,
  public.product_translations,
  public.product_images,
  public.product_documents,
  public.product_prices,
  public.settings
to authenticated;

grant select on public.price_history to authenticated;

grant select, update on public.orders to authenticated;
grant select on public.order_items, public.order_status_history to authenticated;

grant select, insert, update, delete on public.supplier_batches, public.supplier_batch_items to authenticated;
grant usage, select on sequence public.supplier_batch_number_seq to authenticated;

grant select, update on public.rfq_requests, public.withdrawals to authenticated;

grant select on public.audit_log to authenticated;

-- stripe_events: intentionally no grants for anon/authenticated (service role only).
