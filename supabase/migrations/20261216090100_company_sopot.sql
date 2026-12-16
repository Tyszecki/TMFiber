-- Company details given by the owner on 2026-12-15:
-- address 81-815 Sopot, ul. Józefa Kraszewskiego 32; e-mail kontakt@tmfiber.pl; the same address for returns.
-- TMFiber is the importer / economic operator responsible in the EU (GPSR) – confirmed by the owner.
-- The VAT number, the full registered name and bank accounts are intentionally not set yet.
-- Other company fields (phones, WhatsApp, Telegram) are kept.

update public.settings
set value = value
  || jsonb_build_object(
    'address', jsonb_build_object('street', 'ul. Józefa Kraszewskiego 32', 'postal_code', '81-815', 'city', 'Sopot', 'country', 'PL'),
    'email', 'kontakt@tmfiber.pl',
    'vat_id', null
  )
where key = 'company';

update public.settings
set value = '{"name": "TMFiber", "address": "ul. Józefa Kraszewskiego 32, 81-815 Sopot, Polska", "contact": "kontakt@tmfiber.pl"}'::jsonb
where key in ('return_address', 'eu_responsible_person');
