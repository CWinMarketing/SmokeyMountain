# Architecture

## Why not Shopify, and why Medusa

Shopify (and Shopify Plus) is the default choice for most merchants because it's fast to launch and fully managed. For Win-R Automotive it has two specific drawbacks:

1. **Transaction fees at scale.** Shopify Plus starts around $2,300+/month plus 0.6-2% per transaction if you don't use Shopify Payments. A self-hosted stack has no per-transaction platform fee — just infrastructure cost (roughly $50-300/month for this scale).
2. **Vehicle fitment doesn't fit Shopify's data model.** Fitment apps (Partly, Fleet, etc.) bolt a year/make/model filter onto Shopify's product schema from the outside. Because we need fitment as a first-class, queryable concept (and eventually a real ACES/PIES feed), owning the schema matters more than the convenience of a managed platform.

Medusa v2 is open-source, self-hosted, and modular: core commerce (products, carts, checkout, customers, orders) plus an admin dashboard, with a clean way to add custom modules (like the fitment module here) without forking the framework.

## Division model: categories, not separate storefronts

Win-R Racing, Win-R Collective, and Win-R Sim share one domain, one nav, one cart, one checkout, and one customer account system — this was an explicit decision, not a technical shortcut. Internally, each division is:

- A top-level **Product Category** (`Win-R Racing`, `Win-R Collective`, `Win-R Sim`), each carrying `metadata.division` (`"racing" | "collective" | "sim"`).
- Subcategories under it (e.g. Racing → Brakes, Suspension, ...) also carry the same `metadata.division`, so any category - top-level or not - can be checked directly without walking up the parent chain.

The storefront reads `metadata.division` to decide:
- Which **theme** to apply (see below).
- Whether to render the **vehicle fitment UI** (Racing only) or a **spec sheet** (Sim only, from product `metadata`) on a product page.

An alternative considered was Medusa Sales Channels per division - rejected because Sales Channels are meant to separate *storefront/API surfaces* (e.g. web vs. wholesale), not to group products within one shared storefront.

## Division theming: one layout, three skins

`storefront/src/modules/divisions/theme-config.ts` defines a small token set per division (accent color, surface color) and `DivisionThemeProvider` sets them as CSS custom properties on a wrapping `<div>`. Components reference them via Tailwind arbitrary values (e.g. `hover:text-[var(--division-accent)]`). This means the nav, footer, cart, checkout, account pages, and PDP/PLP *shells* are never duplicated — only the CSS variables change per division, plus small content differences (hero copy, which fitment/spec component renders).

## Fitment module

See [fitment-data-model.md](fitment-data-model.md) for the schema and [future-turn14-ingestion.md](future-turn14-ingestion.md) for how it absorbs a real supplier feed later. In short: a custom Medusa module (`backend/apps/backend/src/modules/fitment/`) with `Vehicle` and `ProductFitment` data models, exposed via custom Store API routes under `/store/fitment/*` for the cascading year/make/model/engine selector, PLP filtering, and PDP fit-confirmation.

**Design choice worth calling out:** `ProductFitment.product_id` is a plain text column, not a formal Medusa module link (`defineLink`). Medusa v2 supports attaching extra columns to a module link, but it's a newer, less battle-tested part of the API (see [medusajs/medusa#14079](https://github.com/medusajs/medusa/issues/14079)). Since the fitment module already needs its own join table (`is_universal`, `notes`), storing `product_id` directly on it is simpler and avoids that rough edge entirely, at the cost of not having a formal DB-level foreign key into the core Product module - acceptable since Medusa's own module architecture already keeps modules schema-isolated by design (no cross-module foreign keys anywhere in Medusa core either).

## Request flow

```
Browser
  │
  ├─ Server-rendered pages (Next.js server components)
  │     → calls backend via MEDUSA_BACKEND_URL (internal Docker hostname)
  │
  └─ Client-side fitment selector / fit-check (browser fetch)
        → calls backend via NEXT_PUBLIC_MEDUSA_BACKEND_URL (host-published URL)

Next.js storefront ──HTTP──> Medusa backend ──> PostgreSQL
                                     │
                                     └──> Redis (event bus / cache)
```

The split between `MEDUSA_BACKEND_URL` (server-side, internal) and `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (client-side, host-published) matters inside Docker: the storefront container can reach the backend container at `http://backend:9000`, but a user's browser cannot - it needs `http://localhost:9000` (or the real public hostname in production).

## Payments

Medusa always registers its built-in manual/system payment provider (`pp_system_default`), so checkout works end-to-end with no external configuration. `backend/apps/backend/medusa-config.ts` conditionally registers the Stripe provider only when `STRIPE_API_KEY` is set in the environment - the backend boots cleanly either way.

## Fast follows (not Milestone 1)

- Real deployment: Medusa Cloud, or a VPS/managed Postgres+Redis for the backend and Vercel for the storefront.
- Real payments: swap Stripe test keys for live keys; no code changes needed.
- Search: a Meilisearch/Algolia sync job, if category browsing + fitment filtering stop being enough as the catalog grows.
- Vehicle-level fitment granularity down to specific part numbers/variants (currently fitment is at the product level, not the variant level - fine for hand-seeded data, worth revisiting once real ACES application data lands).
