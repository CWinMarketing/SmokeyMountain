# Win-R Automotive

A custom, self-hosted e-commerce platform for Win-R Automotive's three divisions:

- **Win-R Racing** — automotive aftermarket performance parts, with year/make/model/engine vehicle fitment search.
- **Win-R Collective** — bespoke, automotive-inspired apparel.
- **Win-R Sim** — sim racing gear.

All three divisions live on one site with a shared nav, cart, account, and checkout, differentiated by theming and category.

This is **Milestone 1**: a working, fully demoable foundation seeded with realistic sample data. See [Out of scope](#out-of-scope-for-milestone-1) below for what's deliberately not built yet.

## Stack

- **Backend**: [Medusa v2](https://docs.medusajs.com/) (open-source, self-hosted headless commerce) — products, carts, checkout, customers, orders, admin dashboard, plus a custom **fitment module** (`backend/apps/backend/src/modules/fitment/`) for vehicle/parts-fitment data.
- **Frontend**: Next.js (App Router), vendored from Medusa's official storefront starter and customized for the 3-division layout and fitment UI.
- **Database**: PostgreSQL. **Cache/events**: Redis.
- **Payments**: Medusa's built-in manual/system provider by default (checkout works with zero external keys); Stripe is added automatically if `STRIPE_API_KEY` is set.

See [docs/architecture.md](docs/architecture.md) for the full design, [docs/fitment-data-model.md](docs/fitment-data-model.md) for how vehicle fitment is modeled, and [docs/future-turn14-ingestion.md](docs/future-turn14-ingestion.md) for how a real Turn14/ACES-PIES catalog feed will plug in once that integration is approved.

## Setup

Requires Docker and Docker Compose.

```bash
cp .env.example .env   # defaults work as-is for local dev

docker compose up -d postgres redis
docker compose run --rm backend npx medusa db:migrate
docker compose run --rm backend npx medusa exec ./src/scripts/seed.ts
docker compose run --rm backend npx medusa user -e admin@winr.test -p supersecret
docker compose up -d backend storefront
```

The seed step prints a publishable API key (`Publishable API key: apk_...`) — look it up in Medusa Admin (Settings → API Key Management, "Win-R Storefront") for its token value (`pk_...`), and set it as `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` in the storefront's environment (or `.env` at the repo root, which `docker-compose.yml` reads) before starting the storefront.

Once running:

| What | URL |
| --- | --- |
| Storefront | http://localhost:8000 |
| Medusa Admin | http://localhost:9001 (or `:9000/app` outside Docker) |
| Store/Admin API | http://localhost:9000 |

On subsequent runs, `docker compose up` alone is enough — migrations/seeding are one-off steps, not part of the container's normal startup (the backend still runs migrations on every boot, which is a no-op once the schema is current; seeding is never re-run automatically).

## What's seeded

- 47 vehicles across 14 make/model lines (Ford, Chevrolet, Dodge, Toyota, Honda, Subaru, BMW, Nissan), each with specific model years and engines.
- 59 products: 30 Racing parts (mostly fitted to specific vehicles, a few marked universal-fit), 17 Collective apparel items (size/color variants), 12 Sim gear items (with spec metadata).
- 110 fitment links between Racing products and vehicles.
- US region/store, standard + express flat-rate shipping, unlimited inventory (for demo purposes).

All of it is realistic placeholder data — not a real supplier catalog. See [docs/future-turn14-ingestion.md](docs/future-turn14-ingestion.md).

## Out of scope for Milestone 1

- **Live Turn14/ACES-PIES catalog ingestion** — blocked on Turn14 distributor approval. The fitment data model is built so this plugs in later without a schema rewrite.
- **Production hosting/deployment** — this milestone is local-/demo-runnable via Docker Compose only.
- **Real payment processing** — Stripe wiring exists but needs real keys; manual/COD provider is the working default.
- **Email/SMS notifications** beyond Medusa's defaults.
- **Dedicated search infrastructure** (Meilisearch/Algolia) — category browsing and the fitment filter cover Milestone 1's needs.

## Repo layout

```
backend/        Medusa v2 app (apps/backend) - products, fitment module, API routes, seed script
storefront/     Next.js storefront - division pages, fitment UI, theming
docker-compose.yml
docs/           architecture, fitment data model, future Turn14 ingestion plan
```
