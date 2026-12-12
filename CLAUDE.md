# CLAUDE.md – project context

Online shop (B2C + B2B) for fibre-optic spools (1–90 km) and "sky"/"ground" communication modules
for fibre-controlled unmanned vehicles. Customers in Poland, the EU and Ukraine. Goods are ordered
from the supplier (China) after payment; the customer sees the lead time on the site.

Full specification: `PROMPT_SKLEP.md` (Polish). Read it before larger changes – especially
section 0 (working rules) and section 17 (stages).

@AGENTS.md

## Owner communication
- The owner is **not a programmer**. Talk to them in **Polish**, plain language, briefly.
- Code, code comments and commit messages in **English**.
- After each stage: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, fix errors,
  commit, then 3–6 sentences to the owner (what is ready, how to see it, what is needed from them).
  Stop and wait at checkpoints marked ⏸ in the spec.

## Stack
- Next.js 16 (App Router, `cacheComponents` + `partialPrefetching`, `proxy.ts` instead of middleware),
  React 19, TypeScript strict, npm.
- **This Next.js version differs from older training data** – read `node_modules/next/dist/docs/` first.
- Tailwind CSS 4 (CSS-first config in `src/app/globals.css`, default palette removed – only design tokens).
- Radix UI (`radix-ui` package), lucide-react icons (`strokeWidth={1.5}`).
- next-intl 4 with `next/root-params` (no `setRequestLocale`), localized `pathnames`.
- Planned: Supabase (@supabase/ssr, RLS), Stripe Checkout, Resend + React Email,
  @react-pdf/renderer, Fakturownia via `InvoiceProvider`, Zod + React Hook Form, Vitest, Playwright + axe.

## Commands
| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` / `npm start` | Production build / run |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest unit tests (`tests/unit`, `src/**/*.test.ts`) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` from migrations (PGlite, no Docker) |
| `npm run db:seed:generate` | Regenerate `supabase/seed.sql` from `scripts/generate-seed.mjs` |

## Structure
- `src/app/[locale]/…` – all public pages; `[locale]/layout.tsx` is the root layout.
  Folder names are **English internal paths**; public localized URLs come from
  `src/i18n/routing.ts` (`pathnames`). Every new route must be added there for all 10 locales.
- `src/i18n/` – routing, navigation helpers (`Link`, `redirect`, `useRouter`, `getPathname`), request config.
- `src/proxy.ts` – next-intl locale routing (later also Supabase session refresh).
- `src/components/ui` – design-system primitives; `src/components/layout` – header/footer etc.
- `messages/{locale}.json` – all UI text. `pl` is the reference file; tests enforce identical keys
  and placeholders in all locales and no exclamation marks.
- `supabase/migrations/` – the only way to change the database schema. After changing a migration run
  `npm run db:types` and `npm test` (DB/RLS tests in `tests/db` run on PGlite with Supabase stubs).
- Data access: `src/lib/supabase/` (`public.ts` cookieless anon client for cached reads, `server.ts` user session,
  `admin.ts` service role – server only). Catalog reads in `src/lib/catalog/queries.ts` use `"use cache"` +
  `cacheTag("catalog")`; settings use `cacheTag("settings")`. Revalidate these tags after admin edits.
- Pure business logic (tested): `src/lib/pricing`, `src/lib/lead-time.ts`, `src/lib/catalog/{filters,localize,related}.ts`.
- No Docker on the dev machine: `supabase start` is not available. Use the linked remote **test** project.
- `docs/` – owner-facing docs in Polish (`TODO-wlasciciel.md`, `decyzje.md`, `design.md`, …).

## Conventions and rules
- **No hard-coded UI strings** in components – always `useTranslations` / `getTranslations`.
  Exceptions: language endonyms (`src/i18n/locale-names.ts`) and technical label motifs like `SPEC // 01`.
- **Do not invent data**: product specs, prices, company data, legal text, shipping rates → `TODO`
  and list in `docs/TODO-wlasciciel.md`.
- **Secrets**: never ask the owner to paste keys into chat. Keys go to `.env.local` (git-ignored),
  documented in `.env.example`. Never log secrets.
- **Ask before**: creating a remote repo, any paid action, deleting files outside the project,
  deploying to Vercel, operations on the production database.
- Money is stored as integer minor units (grosze/cents). The server always recalculates prices.
- Small decisions: make them and record them in `docs/decyzje.md`.
- Tone of copy: factual, technical, polite; no exclamation marks; no "bojowy/kamikaze/zabójczy";
  Polish UI uses impersonal forms, e-mails use "Państwo".
- Design: dark graphite UI, 4 px radius, 1 px borders, no gradients/shadows, one primary button per view.
  Tokens and contrast notes in `docs/design.md`.
- Cache Components: `new Date()`/`Date.now()` in Server Components need `"use cache"` or a dynamic
  boundary; dynamic per-request data must sit inside `<Suspense>`.

## Checkout and payments (stage 3)
- Pricing/VAT/shipping/flags are pure functions in `src/lib/checkout`, `src/lib/tax`, `src/lib/shipping` (fully tested).
  The server always re-prices from the DB (`quote.server.ts`); the browser only sends product ids and quantities.
- Order placement: `src/lib/orders/create.server.ts`; fulfilment after payment: `fulfill.server.ts`;
  Stripe webhook `src/app/api/stripe/webhook/route.ts` (signature + `stripe_events` idempotency).
- E-mails: templates in `src/emails`, composed in `src/lib/email/order-emails.tsx` (translated via `Emails` messages,
  admin e-mails via `messages/admin/pl.json`). Dev preview: `/api/dev/emails`. No RESEND_API_KEY → e-mails are skipped.
- Proforma PDF: `src/lib/pdf/proforma.tsx` (fonts vendored in `src/lib/pdf/fonts`).
- Invoices: `InvoiceProvider` in `src/lib/invoices` (Fakturownia), enabled by `INVOICING_ENABLED=true`.
- Server Actions cannot use `next/root-params`: pass `locale` explicitly.

## Accounts, withdrawal, RFQ (stage 4)
- Auth: `src/lib/auth/actions.ts` (Server Actions), callback `src/app/api/auth/callback/route.ts`, session refresh in `src/proxy.ts`.
  Current user: `getCurrentUser()` (`src/lib/auth/user.server.ts`) – reads cookies, so call it inside `<Suspense>`.
- Rate limiting: `allowAttempt()` in `src/lib/security/rate-limit.server.ts` (DB function `hit_rate_limit`);
  Turnstile optional via env (`src/lib/security/turnstile.server.ts`).
- Withdrawal: `src/lib/withdrawal` (pure eligibility + actions). RFQ: `src/lib/rfq/actions.ts`.
- Legal documents: Markdown in `content/legal/{locale}/` rendered by `LegalPage`; skeleton generator never overwrites.
- New tables must also get GRANTs (see `supabase/migrations/*_grants.sql`); hosted Supabase does not grant by default.

## SEO, accessibility (stage 6)
- Metadata: `pageMetadata()` / `localizedAlternates()` in `src/lib/seo/metadata.ts` (canonical, hreflang incl. x-default, Open Graph).
  next-intl `alternateLinks` is off – every public page must set its own alternates.
- JSON-LD builders in `src/lib/seo/json-ld.tsx` (always render through `<JsonLd>`, which escapes `<`).
- `src/app/sitemap.ts` / `robots.ts` use pure builders in `src/lib/seo`; robots blocks everything outside production.
- `createSupabaseServerClient()` calls `await io()` after reading cookies (Supabase reads the clock).
- Accessibility: `npm run test:e2e` runs axe (WCAG 2.1 AA) on key pages, desktop + mobile (`tests/e2e/a11y.spec.ts`).
  An accessible name must start with/contain the visible text (use `sr-only` text, not `aria-label`, on links with visible text).

## End-to-end tests (stage 7)
- `npm run test:e2e` builds and starts the app on port 3200 with `E2E_TEST_MODE=1` (never active in production):
  e-mails go to `.e2e/outbox/*.json`, VAT numbers starting with "E2E" are valid without VIES.
- Purchase flows (`tests/e2e/purchase.spec.ts`) run on the test Supabase project; Stripe payment is confirmed with a signed
  webhook event (`sendStripeEvent`). Tests clean up `e2e+…@example.com` orders, the temporary admin and stock.
- Owner docs: `docs/admin.md`, `docs/go-live.md`, README (Vercel deployment, production webhook).

## Sales switch and hosting (addendum)
- `settings.sales_enabled` (public, default false) → `PublicSettings.salesEnabled`. Off: product pages show "Request a quote"
  (link to `/wholesale?product=SKU&qty=N`, prefilled by `RfqFormFromQuery`), header cart hidden, cart/checkout show `<SalesSoon>`,
  `isCheckoutBlocked()` refuses orders server-side. On + production: go-live conditions still apply (`isCheckoutOpen`).
- e2e: `POST /api/e2e/settings` (test mode only) toggles sales and expires the settings cache; purchase tests switch sales on.
- Hosting: `output: "standalone"`, `vercel.json` regions fra1, no Vercel-only services; `npm run start:standalone` (also used by e2e).

## Admin panel extensions (customers, admins, statistics)
- Customers list (`src/lib/admin/customers.ts`, pure + tested) merges profiles, orders and RFQs by e-mail; filters live in
  `searchParams`. Orders/RFQ lists: `src/lib/admin/{orders,rfq}-list(.server).ts` (server-side filters, pagination, CSV via
  `/api/admin/{customers,orders,rfq}/csv`, `toCsv()` neutralises formulas).
- Admin role changes: `src/lib/admin/actions/roles.ts` + rules in `roles.ts`; DB trigger `profiles_keep_one_admin`.
- Statistics: cookie-less beacon `<Tracker>` (shop layout) → `POST /api/t` → `analytics_events`; `track(name)` for shop events
  (names in `src/lib/analytics/event.ts`). Dashboard `/admin/analytics` reads `analytics_summary()` (service role only).
