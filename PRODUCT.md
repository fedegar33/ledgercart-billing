# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Internal Finance and Billing Operations teams working on desktop web.
- **Job to be done:** Review storefront orders, verify pricing breakdowns, inspect outbound order webhook payloads, and confirm persisted invoice records across the billing lifecycle.

## Product Purpose

LedgerCart Billing is an internal storefront billing and invoice operations console. It provides Finance Ops with a single place to monitor order status (`DRAFT`, `PENDING`, `ISSUED`) and inspect how each order is represented across the storefront cart view, the order pricing API and webhook payload, and the accounting invoice ledger.

Success means an operator can quickly locate any order, verify its line items and applied discount/tax rates, and inspect all three billing surfaces without switching tools or querying the database directly.

## Positioning

Single-screen auditability across three independent billing surfaces on every order detail view: the client-side Cart UI Summary, the Order API & Webhook Preview, and the Stored Invoice record backed by SQLite.

## Operating Context

- Used internally by Finance Ops teams operating in USD (`USD · Finance Ops`).
- Core daily workflow starts on the Orders overview (`/`), scanning statuses (`ISSUED`, `PENDING`, `DRAFT`) and totals, then drilling into individual order detail records (`/orders/[id]`) to inspect line items, client cart calculations, API/webhook JSON payloads, and stored invoice figures.
- Backed by a local SQLite database via Prisma (`prisma/dev.db`) and HTTP JSON endpoints (`GET /api/orders`, `POST /api/orders`, `GET /api/orders/[id]`).

## Capabilities and Constraints

- **Three strictly separate calculation and presentation surfaces:**
  1. Client-side **Cart UI Summary** (`src/lib/formatters/cartMath.ts` and `src/components/CartSummary.tsx`).
  2. Server-side **Order API & Webhook Preview** (`src/services/orderPricing.ts`, `src/webhooks/orderWebhook.ts`, `/api/orders/[id]`).
  3. Persisted **Stored Invoice** ledger (`src/services/invoiceService.ts`, SQLite `Invoice` model).
- **Contractual invariants:**
  - Currency is fixed to `"USD"`.
  - Outbound webhook payloads (`event: "order.calculated"`) strictly serialize `subtotalCents`, `discountCents`, `taxCents`, and `totalCents` as integer cents.
  - Order and invoice lifecycle statuses follow the deterministic set: `DRAFT`, `PENDING`, `ISSUED`.
- **Open / undecided product decisions:**
  - Whether interactive order creation/editing or invoice status transitions will be added to the UI later (currently `POST /api/orders` exists as an API route; UI is inspection-focused).
  - Authentication, role-based access control, and multi-currency support are not currently in scope.

## Brand Commitments

- **Product name:** LedgerCart Billing.
- **Voice:** Clear, direct, operational finance terminology (SKUs, line items, unit prices, discount/tax percentages, integer cents, invoice numbers, UTC timestamps).

## Evidence on Hand

- Seeded SQLite catalog of 19 point-of-sale and fulfillment hardware/supply products (`prisma/seed.ts`).
- 8 seeded orders (`ORD-1001` through `ORD-1008`) spanning `DRAFT`, `PENDING`, and `ISSUED` statuses with corresponding stored invoices (`INV-1001` through `INV-1008`).
- Automated Vitest suites verifying webhook integer-cent contract (`tests/webhookContract.test.ts`) and order pricing (`tests/orderPricing.test.ts`).
- **Absences:** No external customer testimonials, production revenue benchmarks, live payment processor credentials, or custom brand photography exist; future work must not fabricate them.

## Product Principles

1. **Preserve surface separation:** Never collapse or hide the distinction between Cart UI Summary, Order API & Webhook Preview, and Stored Invoice; each surface represents an independent source of truth for Finance Ops inspection.
2. **Contract precision first:** Integer-cent payloads, USD formatting, SKU details, discount/tax rates, and deterministic status values (`DRAFT`, `PENDING`, `ISSUED`) must remain exact and unambiguous.
3. **Scan-to-inspect flow:** Make it effortless to scan the full order ledger on `/` and drill directly into full line-item and multi-surface verification on `/orders/[id]`.
4. **Factual operational data only:** Present only real database records, calculated outputs, and persisted invoice timestamps without synthetic metrics or marketing filler.
