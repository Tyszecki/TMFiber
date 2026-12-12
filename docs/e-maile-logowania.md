# E-maile logowania (Supabase Auth) z marką TMFiber

Supabase domyślnie wysyła e-maile ze swojego serwera, ze swojego adresu i z angielskim szablonem.
Żeby klient dostał e-mail od „TMFiber <no-reply@tmfiber.pl>” z logo sklepu, potrzebne są dwie rzeczy.

## 1. Nadawca: własny serwer SMTP (Resend)

1. https://resend.com → **Domains** → **Add domain** → `tmfiber.pl`, region **Ireland (eu-west-1)**.
2. Resend pokaże 3–4 rekordy DNS (DKIM `resend._domainkey`, MX i TXT dla `send`). Dopisać je w OVH
   (Domeny → tmfiber.pl → Strefa DNS → Dodaj rekord). Istniejących rekordów MX/SPF poczty Zimbra **nie ruszać** –
   rekordy Resend dotyczą subdomeny `send`, więc nie kolidują.
3. W Resend kliknąć **Verify** (zwykle kilka minut do godziny).
4. Resend → **API Keys** → **Create API key** (uprawnienie *Sending access*). Klucza nie wklejać do czatu.
5. Supabase → **Authentication → Emails → SMTP Settings** → włączyć **Enable custom SMTP**:
   - Sender email: `no-reply@tmfiber.pl`, Sender name: `TMFiber`
   - Host: `smtp.resend.com`, Port: `465`, Username: `resend`, Password: klucz API z kroku 4
6. Ten sam klucz w Vercel jako `RESEND_API_KEY` (oraz `EMAIL_FROM=TMFiber <no-reply@tmfiber.pl>`) – wtedy działają
   też e-maile o zamówieniach.

## 2. Treść: szablony

Gotowe szablony są w `supabase/templates/` (baner: `public/email/banner.jpg`, źródło `scripts/email-banner.html`, ładowane z www.tmfiber.pl – działają po wdrożeniu na produkcję) (generator: `node scripts/generate-auth-emails.mjs`).
Język wybierany jest automatycznie: polski, ukraiński, a dla pozostałych krajów angielski.

Supabase → **Authentication → Emails → Templates**. Dla każdej zakładki wkleić temat (z `subjects.json`) i treść:

| Zakładka w Supabase | Plik |
| --- | --- |
| Confirm sign up | `confirmation.html` |
| Reset password | `recovery.html` |
| Magic link | `magic_link.html` |
| Change email address | `email_change.html` |
| Invite user | `invite.html` |
| Reauthentication | `reauthentication.html` |
