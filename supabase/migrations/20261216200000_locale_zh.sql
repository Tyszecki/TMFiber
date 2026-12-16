-- Simplified Chinese ('zh') as an additional UI / content locale.

alter domain public.app_locale drop constraint app_locale_check;
alter domain public.app_locale add constraint app_locale_check
  check (value in ('pl', 'en', 'uk', 'de', 'fr', 'it', 'sv', 'da', 'nb', 'fi', 'zh'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_locale text := new.raw_user_meta_data ->> 'locale';
begin
  insert into public.profiles (id, email, full_name, preferred_locale)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when requested_locale in ('pl', 'en', 'uk', 'de', 'fr', 'it', 'sv', 'da', 'nb', 'fi', 'zh')
        then requested_locale
      else 'pl'
    end
  );
  return new;
end;
$$;
