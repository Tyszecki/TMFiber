-- Owner decision 2026-12-12: default lead time 7–21 days (only if the previous default was never edited).
update public.settings set value = '{"min": 7, "max": 21}'::jsonb
where key = 'lead_time_days' and value in ('{"min": 7, "max": 14}'::jsonb, '{"min": 21, "max": 28}'::jsonb);
