-- Owner decision 2026-12-07: default lead time 7–14 days (only if the old default was never edited).
update public.settings set value = '{"min": 7, "max": 14}'::jsonb
where key = 'lead_time_days' and value = '{"min": 21, "max": 28}'::jsonb;
