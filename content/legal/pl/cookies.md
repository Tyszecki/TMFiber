---
version: 1.0-projekt
status: draft
---

> **Projekt z 13.12.2026 – do weryfikacji przez prawnika.** Lista plików odpowiada stanowi kodu Sklepu z 13.12.2026. Przed publikacją należy usunąć tę ramkę i wszystkie oznaczenia.

## 1. Czym są pliki cookies i pamięć przeglądarki

1. **Pliki cookies** („ciasteczka”) to niewielkie pliki tekstowe zapisywane w urządzeniu użytkownika przez przeglądarkę podczas odwiedzania strony internetowej.
2. **Pamięć przeglądarki** (localStorage i sessionStorage) to podobny mechanizm, który pozwala stronie zapisać informacje w urządzeniu użytkownika – w pamięci lokalnej trwale (do usunięcia), a w pamięci sesji do zamknięcia karty przeglądarki.
3. Zasady dotyczące przechowywania informacji i uzyskiwania dostępu do informacji w urządzeniu użytkownika określa art. 399 ustawy z dnia 12 lipca 2024 r. – Prawo komunikacji elektronicznej. Zgoda użytkownika nie jest wymagana, jeżeli przechowywanie lub dostęp są **niezbędne** do świadczenia usługi, której użytkownik wyraźnie żąda.
4. Administratorem Sklepu jest **[DO UZUPEŁNIENIA: dane Sprzedawcy – jak w Regulaminie]**.

## 2. Jakich plików używa Sklep

Sklep TMFiber używa **wyłącznie plików cookies i pamięci przeglądarki niezbędnych do działania Sklepu**. Nie używamy cookies reklamowych, analitycznych ani śledzących podmiotów trzecich. Dlatego Sklep nie wyświetla banera z prośbą o zgodę.

### 2.1. Pliki cookies

| Nazwa | Kto zapisuje | Cel | Czas przechowywania |
| --- | --- | --- | --- |
| `NEXT_LOCALE` | Sklep (www.tmfiber.pl / www.tmfiber.eu) | zapamiętanie wybranej wersji językowej Sklepu, aby przy kolejnej wizycie wyświetlić stronę w tym języku | 1 rok |
| `sb-…-auth-token` (może być podzielony na kilka plików z końcówką `.0`, `.1`) | Sklep (usługa logowania Supabase) | utrzymanie zalogowania do Konta; zapisywany tylko po zalogowaniu | do wylogowania, nie dłużej niż **[DO WERYFIKACJI: 400 dni – domyślne ustawienie biblioteki]** |
| `sb-…-auth-token-code-verifier` | Sklep (usługa logowania Supabase) | zabezpieczenie procesu logowania linkiem e-mail i resetu hasła | do zakończenia logowania **[DO WERYFIKACJI]** |

### 2.2. Pamięć przeglądarki (localStorage / sessionStorage)

| Nazwa | Rodzaj | Cel | Czas przechowywania |
| --- | --- | --- | --- |
| `cart:v1` | localStorage | zawartość koszyka (identyfikatory Produktów i ilości) | do usunięcia przez użytkownika lub złożenia zamówienia |
| `buyer-type` | localStorage | zapamiętanie wyboru „Kupuję jako firma” (ceny netto / brutto) | do usunięcia przez użytkownika |
| `clear-cart-after-order` | sessionStorage | techniczne wyczyszczenie koszyka po złożeniu zamówienia | do zamknięcia karty przeglądarki |
| `tmf-thread-seen` | localStorage | pominięcie animacji wprowadzającej na stronie głównej przy kolejnej wizycie | do usunięcia przez użytkownika **[DO DECYZJI prawnika: czy to „niezbędne” – patrz uwagi dla prawnika; alternatywnie zmiana w kodzie]** |

## 3. Statystyki bez plików cookies

Sklep prowadzi własne statystyki odwiedzin, które **nie korzystają z plików cookies ani pamięci przeglądarki** i nie zapisują adresu IP. Liczba unikalnych odwiedzin ustalana jest na podstawie jednorazowego skrótu (hash) obliczanego na serwerze, który zmienia się codziennie. Statystyki nie są zbierane, jeżeli przeglądarka wysyła sygnał „Do Not Track” lub „Global Privacy Control”. Szczegóły – Polityka prywatności, pkt 4.8.

**[DO WERYFIKACJI: jeżeli zostanie włączona usługa Plausible – działa również bez plików cookies; dopisać ją tutaj.]**

## 4. Usługi podmiotów trzecich

1. **Płatności online (Stripe).** Po wybraniu płatności online użytkownik jest przekierowywany na stronę operatora płatności Stripe (checkout.stripe.com). Stripe może tam zapisywać własne pliki cookies, np. w celu zapobiegania oszustwom, zgodnie ze swoją polityką cookies. Sklep nie ładuje skryptów Stripe na własnych stronach.
2. **Ochrona formularzy (Cloudflare Turnstile)** – **jeżeli jest włączona**: przy formularzach (logowanie, rejestracja, zapytanie ofertowe, odstąpienie od umowy) ładowany jest mechanizm Cloudflare Turnstile służący do odróżnienia ludzi od automatów. **[DO WERYFIKACJI: czy Turnstile jest włączony na produkcji i jakie informacje zapisuje w urządzeniu – według dokumentacji Cloudflare.]**
3. **WhatsApp i Telegram.** Przyciski kontaktu są zwykłymi linkami. Po ich kliknięciu użytkownik przechodzi do serwisu lub aplikacji danego komunikatora, które stosują własne zasady dotyczące cookies i prywatności. Sklep nie osadza na swoich stronach elementów tych serwisów.
4. Czcionki są serwowane z serwera Sklepu (bez łączenia z Google Fonts).

## 5. Jak zarządzać plikami cookies

1. Pliki cookies i pamięć przeglądarki można w każdej chwili usunąć lub zablokować w ustawieniach przeglądarki (zwykle w sekcji „Prywatność” lub „Historia”). Instrukcje są dostępne w pomocy przeglądarki (np. Chrome, Firefox, Safari, Edge).
2. Zablokowanie niezbędnych plików cookies lub pamięci przeglądarki może uniemożliwić korzystanie z niektórych funkcji Sklepu, w szczególności logowanie do Konta i działanie koszyka. Bez pliku `NEXT_LOCALE` Sklep wybierze język na podstawie ustawień przeglądarki.

## 6. Zmiany polityki cookies

Jeżeli Sklep zacznie używać plików cookies, które nie są niezbędne (np. analitycznych lub reklamowych), polityka cookies zostanie zaktualizowana, a przed ich użyciem Sklep poprosi o zgodę.

Wersja 1.0, obowiązuje od **[DO UZUPEŁNIENIA]**.
