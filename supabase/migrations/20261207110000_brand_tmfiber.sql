-- Owner decision 2026-12-07: brand is spelled "TMFiber" (was "TMfiber").
-- Only values still equal to the old default are changed; edits made in the admin panel are kept.
update public.settings
set value = jsonb_set(value, '{brand_name}', '"TMFiber"')
where key = 'company' and value->>'brand_name' = 'TMfiber';

update public.settings
set value = jsonb_set(value, '{legal_name}', '"TMFiber"')
where key = 'company' and value->>'legal_name' = 'TMfiber';
