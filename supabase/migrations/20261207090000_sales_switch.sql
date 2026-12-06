-- Sales switch: while false, checkout is closed ("the shop will accept orders soon") and product pages
-- offer "Request a quote" instead of the cart. Turning sales on is a single change in the admin settings.
insert into public.settings (key, value, is_public, description) values
(
  'sales_enabled',
  'false'::jsonb,
  true,
  'When false, checkout is disabled and products can only be enquired about (request a quote).'
)
on conflict (key) do nothing;
