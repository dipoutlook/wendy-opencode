# Copilot instructions

## Current application

Wendy's Bakehouse currently runs as a static Vite storefront. The original page and interactions live in the root `index.html`; preserve its markup and behavior when making visual changes. The Tailwind CSS 4 polish layer is `src/site-polish.css`, loaded after the page's original styles.

Product images and the original pricing/config scripts live in `public/`. `public/config.js` has an empty `ORDER_URL`, so online checkout and contact submission are intentionally not enabled. Never expose service-role keys, Stripe secrets, or other privileged credentials to browser code.

The current checkout does not include an admin dashboard or deployed backend schema. Do not claim those are implemented or turn on payment collection without server-side price validation, authorization, and payment-state handling.

## Commands

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run lint`
- `npx tsc --noEmit`

Keep changes focused. Do not replace the supplied storefront with a new framework or page layout unless explicitly requested.
