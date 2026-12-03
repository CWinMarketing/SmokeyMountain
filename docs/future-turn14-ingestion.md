# Future: Turn14 / ACES-PIES ingestion

Win-R Automotive is pursuing Turn14 Distribution's API/dropship program. It isn't approved yet, so Milestone 1 ships with hand-seeded sample data (see `backend/apps/backend/src/scripts/seed.ts`). This document is the plan for swapping that out once Turn14 access is granted - written now, while the fitment module's design decisions are fresh, so it doesn't have to be re-derived later.

## The core claim: no schema rewrite needed

`seed.ts` already proves the target shape works: it calls `fitmentModuleService.createVehicles(...)` and `fitmentModuleService.createProductFitments(...)` directly, in bulk, to populate the same `Vehicle` and `ProductFitment` tables a real import would write to. A Turn14 ingestion job is the same two calls, fed from Turn14's data instead of a hardcoded array.

## What the import job will look like

1. **Scheduled job** (Medusa's job system, `backend/apps/backend/src/jobs/`) polling Turn14's API (or an ACES/PIES file drop, if that's how the feed is delivered) on some interval.
2. **Vehicle ingestion**: parse Turn14's application data (ACES `<App>` elements reference a `BaseVehicleID`, which resolves to year/make/model/submodel/engine via VCdb reference tables) and upsert into `Vehicle`, keyed on the year/make/model/submodel/engine tuple to avoid duplicates. If Turn14's feed exposes VCdb IDs directly, consider storing the source `base_vehicle_id` as an extra column on `Vehicle` for exact dedup instead of a tuple match.
3. **Product ingestion**: map Turn14's PIES product data (descriptions, specs, images, pricing) onto Medusa's `createProductsWorkflow` - the same workflow `seed.ts` already uses - keyed on Turn14's part number (stored as the product's SKU, as seed.ts already does for seeded products).
4. **Fitment linking**: for each ACES application record, upsert a `ProductFitment` row linking the ingested product to the matching `Vehicle`, carrying any ACES qualifier text into `notes`.
5. **Pricing/inventory sync**: a separate, more frequent job updating `ProductVariant` prices and Medusa's inventory levels from Turn14's live stock/price feed - this is a normal commerce-data sync or Turn14 for your own platform, not something the fitment module is involved in.

## What this means for the current schema

Nothing changes. `Vehicle` and `ProductFitment` stay exactly as defined in [fitment-data-model.md](fitment-data-model.md). If Turn14's data turns out to need fitment at the *variant* level rather than the *product* level (a real possibility - ACES applications can be part-number-specific in ways a Medusa product's variants might split across), that's an additive change (an optional `variant_id` column on `ProductFitment`), not a restructuring.

## Open questions to resolve once Turn14 approval comes through

- Exact feed delivery mechanism (REST API vs. scheduled ACES/PIES XML file drop) - changes how the job is triggered, not what it writes.
- Whether Turn14 exposes VCdb `BaseVehicleID`s directly (preferred, exact dedup) or only descriptive year/make/model/engine text (requires fuzzier matching against existing `Vehicle` rows).
- Update cadence expectations (how often Turn14's catalog changes) to size the job's polling interval.
