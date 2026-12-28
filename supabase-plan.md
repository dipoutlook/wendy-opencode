# Supabase Production Delivery Plan

## Goal

Deliver the Wendy's Bakehouse commerce platform without replacing the existing static storefront, using a reliable implementation sequence and explicit production-readiness gates.

## Current state

- The storefront remains a static Vite site. Its `ORDER_URL` is blank and it is not connected to a live ordering API.
- A separate React/Tailwind `/admin.html` exists with overview, orders, catalogue/pricing, settings, messages, audit history, admin checks, and product-image upload.
- Supabase migrations and a catalogue seed exist. They include RLS/storage foundations, payment/admin RPCs, 70/30 cake payment policy, full-payment pastry policy, integer-cent prices, delivery fee bands, and cake-modifier defaults. A compatibility migration adds pricing defaults to previously migrated projects without overwriting existing admin settings; the seed does not overwrite existing catalogue records.
- A pure server-side pricing module covers route-distance bands, deposit rounding, full-payment product types, and avoiding duplicate modifier charges. It is not yet wired to an Edge Function or storefront.
- Local lint, type-check, production build, five pricing unit tests, and JSON/value checks pass. SQL has not been applied or validated against a live Supabase/PostgreSQL instance.
- Supabase Edge Functions, public storefront API integration, pastry ordering, live Auth provisioning, and Vercel deployment remain incomplete.
- The repo has both Bun and npm lockfiles; Bun is not available in the current environment. `.env` removal is staged, and `.env.example` no longer recommends putting private credentials on Vercel.
- No Supabase, Stripe, Maps, or Vercel project credentials are available. Do not infer deployment or production readiness.

## Architecture and fixed business rules

- Keep Vercel as the static host for the existing storefront and separate admin entry; use Supabase Auth, Postgres/RLS, Storage, and Edge Functions for backend responsibilities.
- Keep all canonical pricing/order validation on trusted server code. Money in persistence and calculations is integer cents.
- Cakes require a 70% deposit, with the remaining balance due at pickup or delivery. Pastry/snack-box orders are paid in full.
- Delivery is calculated from trusted route distance and the configured business origin. The configured upper-bound fee bands are 15/20/25/30/35/40/45/50 km at 2500/3000/3500/4000/4500/5500/6000/6500 cents. Above 50 km is manual quote only. Never trust a browser-supplied distance or fee.
- Imported `price_options` are already the final sale prices, including any design surcharges represented by legacy modifier flags. Do not add a modifier surcharge again on top of a stored option price. Modifier defaults are 2000 cents for decor, 1000 cents for red trim, and 2000 cents for strong colour; fixed product additions use `add_cents` (Wild One Safari is 3500 cents). If the product model later supports customer-selectable modifiers, represent base price and selected modifier charges explicitly and test against double charging.
- Preserve the current storefront's markup and content direction. Update payment copy before enabling checkout. No public admin sign-up or browser-provided role is permitted.
- Private service-role, Stripe, and Maps credentials belong only in Supabase Function secrets. Vercel receives public Supabase URL/publishable key/project ID only.

## Reliable execution sequence

### 1. Secure and standardize the toolchain

- Confirm `.env` is absent from the Git index while preserving only an ignored local copy when needed; never print/read secret values.
- Review history/exposure out of band and rotate any credentials that may have been committed.
- Choose the canonical package manager. Prefer Bun to match `bun.lock`/`bunfig.toml`; verify install, lint, type-check, and build using Bun before removing the npm lockfile or changing Vercel commands.
- Keep public browser configuration separate from Supabase/Stripe/Maps secrets.

### 2. Harden and validate schema, migrations, and seed

- Review tables, constraints, RPCs, grants, RLS policies, storage policies, audit behavior, and payment transitions.
- Make seed application repeatable without overwriting admin-edited catalogue/settings unintentionally.
- Run migrations and seed in a staging Supabase project (or a local PostgreSQL/Supabase instance); verify schema, indexes, constraints, all integer-cent values, product counts/options, and setting values.
- Verify anonymous users can read only active products/public settings and cannot access orders, messages, payments, admin users, or private settings.

### 3. Provision admin-only Auth and operations

- Disable public sign-up; create the initial Auth account out of band and add its user ID to the admin allowlist.
- Verify admin access is determined by the database `is_admin` check/RLS, not UI state or JWT claims supplied by the browser.
- Exercise catalogue CRUD, image upload/delete, message status, order status transitions, payment reconciliation, and audit entries as admin and non-admin.

### 4. Implement trusted commerce and payment functions

- Add server-side order creation and contact-message functions with schema validation, rate limiting, explicit errors, and idempotency.
- Re-fetch active products/prices server-side; validate option, quantities, lead times, requested date, fulfillment, and modifier eligibility. Ignore client-supplied totals.
- Calculate item subtotal from the selected final `price_options` value, server-verified delivery fee, total, deposit/full amount due now, and remaining balance in one shared pricing path using integer arithmetic. Apply only explicitly selected extra charges; never re-apply modifiers already included in the option. Persist immutable item/price snapshots transactionally.
- Resolve driving distance from the verified server-side business origin using the configured Maps service. If unavailable, failed, or over 50 km, do not invent a fee or accept auto-priced delivery; direct to the manual contact path.
- Add Stripe Checkout only when secrets are configured. Verify webhook signatures, event/order/amount/currency, and idempotently update payment/order states. Browser return is never proof of payment.
- Keep e-Transfer pending until admin reconciliation; enforce initial cake deposit or full pastry payment and prevent balance overpayment.

### 5. Connect storefront and finish customer flows

- Load active products and public settings from Supabase without replacing the existing static page structure.
- Connect cake ordering/contact to the trusted functions and add a pastry/snack-box order flow.
- Show a server-authoritative price breakdown, deposit/balance terms, payment state, and actionable error/success feedback.
- Update customer-facing policies to 70% cake deposit / balance due at pickup or delivery and full payment for pastry/snack-box orders. Keep checkout disabled if required backend configuration is missing.

### 6. Align admin UI and store settings

- Ensure product/price changes and order/payment actions use protected operations and produce audit entries.
- Confirm delivery bands, modifier values, lead times, rush policy, and public/private settings are editable only by authorized admins where appropriate.
- Confirm accessible error/empty/loading states and responsive behavior.

### 7. Deploy and validate a preview

- Create/use a staging Supabase project in an appropriate Canadian region; document backup/retention configuration.
- Set public `VITE_` variables in Vercel and private credentials as Supabase Function secrets.
- Apply migrations, seed data, provision admin, deploy functions, and configure Stripe webhook/Maps only when credentials are available.
- Deploy a Vercel preview and verify `/`, `/admin.html`, assets, runtime API/CORS, authentication, and environment separation.

### 8. Release gate and production activation

- Test delivery boundaries (15 km, just over 15 km, 50 km, above 50 km), modifier combinations, fixed add-on exactly once, integer rounding, and client-total tampering.
- Test 70/30 cake payment lifecycle, full-payment pastry lifecycle, e-Transfer reconciliation, Stripe success/failure/invalid signature/replay/out-of-order webhook, duplicate order requests, and cancellation/status constraints.
- Test public/admin RLS, image storage permissions, audit log, lead-time/minimum quantity validation, missing Maps/Stripe configuration, and responsive storefront/admin UI.
- Enable production checkout only after all blocking checks pass, secrets are rotated/configured, customer policy text is correct, and production domain/environment configuration is verified.

## Dependencies and stop conditions

- Schema/seed validation precedes admin provisioning and commerce functions.
- Admin provisioning and trusted commerce functions precede production storefront checkout.
- Toolchain and secret hygiene precede Vercel preview configuration.
- Integrated storefront/admin, validated database/RLS, and deployed functions precede preview sign-off; preview sign-off precedes production checkout.
- If project credentials or account access are unavailable, finish all local implementation and testable validation, document exact operational steps, and leave production checkout disabled. Never claim a live migration/deployment was completed without evidence.

## Acceptance evidence

- Repository lint, type-check, production build, focused unit/integration tests, and `git diff --check` pass.
- Migration and seed apply cleanly to staging; RLS tests demonstrate anonymous/admin separation.
- Pricing/order tests prove canonical server amounts and payment balances for all specified boundaries and payment methods.
- Preview is reachable and functions/admin/storefront flows work against the intended staging project.
- Production rollout is explicitly gated on user-provided account access and secrets; no credentials are checked into source.

## Reference documentation

- [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite)
- [Supabase Edge Functions and secrets](https://supabase.com/docs/guides/functions)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase Stripe webhook example](https://supabase.com/docs/guides/functions/examples/stripe-webhooks)
