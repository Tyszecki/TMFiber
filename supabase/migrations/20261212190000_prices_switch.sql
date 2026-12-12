-- Price switch: while false, no prices are shown on the site (product cards, product pages, structured data);
-- customers see "price on request" and ask for an offer. Online sales (sales_enabled) always show prices.
insert into public.settings (key, value, is_public, description) values
(
  'prices_visible',
  'false'::jsonb,
  true,
  'When false, prices are hidden on the site and given only as an offer on request.'
)
on conflict (key) do nothing;
