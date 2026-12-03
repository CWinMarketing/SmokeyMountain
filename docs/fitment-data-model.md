# Fitment data model

## Industry context: ACES and PIES

The automotive aftermarket industry (via the Auto Care Association) has two standard data formats:

- **ACES** (Aftermarket Catalog Exchange Standard) — vehicle *application* data: which parts fit which vehicles. Built on a set of relational reference databases - most relevantly **VCdb** (Vehicle Configuration Database), which defines every valid year/make/model/submodel/engine/etc. combination as a normalized set of tables (BaseVehicle, Make, Model, SubModel, EngineBase, and more).
- **PIES** (Product Information Exchange Standard) — *product* data: descriptions, specs, pricing, dimensions, images. Not modeled here yet - Milestone 1's products use Medusa's own product/variant schema directly.

A real Turn14 (or any other distributor) catalog feed is distributed in these formats.

## What's implemented

A custom Medusa module (`backend/apps/backend/src/modules/fitment/`) with two models:

**`Vehicle`** (`backend/apps/backend/src/modules/fitment/models/vehicle.ts`)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | text (PK) | |
| `year` | number | |
| `make` | text | |
| `model` | text | |
| `submodel` | text, nullable | trim level, e.g. "GT", "Limited" |
| `engine` | text, nullable | e.g. "5.0L V8" |
| `drive_type` | text, nullable | unused in Milestone 1 seed data |

**`ProductFitment`** (`backend/apps/backend/src/modules/fitment/models/product-fitment.ts`)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | text (PK) | |
| `product_id` | text | core Medusa `Product.id` - see the note on this in [architecture.md](architecture.md) |
| `vehicle_id` | text, nullable | null when `is_universal` |
| `is_universal` | boolean | true for parts that fit any vehicle (e.g. an oil filter) |
| `notes` | text, nullable | e.g. "requires spacer kit" |

## Deliberate simplification: one row per combination

Real VCdb normalizes a vehicle into several joined tables (a `BaseVehicle` row referencing `Make`/`Model`/`Year` tables, joined to `SubModel` and `EngineBase` through configuration tables). `Vehicle` here is **denormalized**: one row per year/make/model/submodel/engine combination.

This is intentional, not an oversight:

- It matches how the fitment selector actually *queries* data - cascading year → make → model → engine, which is a sequence of `WHERE` filters over one table rather than a chain of joins.
- It doesn't block a future migration: when real VCdb-backed data lands (see [future-turn14-ingestion.md](future-turn14-ingestion.md)), rows get inserted into the same table shape (or the table is normalized behind the same `vehicle_id` that `ProductFitment` already references - `ProductFitment` itself doesn't need to change either way).

## Mapping to VCdb/ACES, for a future engineer

| This model | Real VCdb/ACES equivalent |
| --- | --- |
| `Vehicle` row | A joined view of `BaseVehicle` + `Make` + `Model` + `Year` + `SubModel` + `EngineBase` |
| `ProductFitment` row | An ACES `<App>` (application) element, associating a part number to a `BaseVehicleID` (+ qualifiers) |
| `ProductFitment.is_universal` | ACES's universal fitment flag/convention for parts not tied to a specific vehicle |
| `ProductFitment.notes` | ACES qualifier text (e.g. "Requires (header) for installation") |

PIES (product descriptions, specs, pricing) isn't modeled separately in Milestone 1 - that data lives directly on Medusa's own `Product`/`ProductVariant` records (title, description, images, variant options, prices). A future PIES import would map into those same core Medusa fields rather than a new module.
