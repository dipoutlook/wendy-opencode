# Wendy's Bakehouse

## Current application

- The runnable storefront is the original static HTML site at `index.html`. Preserve its content, DOM structure, and interactions; make visual refinements in `src/site-polish.css` unless a behavior change is explicitly requested.
- Vite builds the static site. Tailwind CSS 4 is processed by `@tailwindcss/vite` in `vite.config.ts`; do not reintroduce the old TanStack Start wrapper for the current storefront.
- `public/img/` contains the supplied product and brand images. `public/prices.js` and `public/config.js` are the original storefront data/config scripts.
- `public/config.js` currently has an empty `ORDER_URL`; online ordering and message submission remain disabled until a trusted backend endpoint is configured. Do not put service-role, payment, or other secret keys in browser code.
- The current checkout does not contain an admin dashboard or deployed backend schema. Do not represent either as implemented or enable payment collection without the required server-side validation and payment-state handling.

## Commands

- `npm run dev` starts the Vite development server.
- `npm run build` creates the production site in `dist/`.
- `npm run preview` previews the production build.
- `npm run lint` runs ESLint.
- `npx tsc --noEmit` type-checks TypeScript files.

Use the repository's existing lockfiles and package configuration; avoid unrelated dependency upgrades.
