# LedgerCart Billing Reconciliation

## Reference: Preparation

### Card: Pre-flight environment and recording checklist

#### EXPECT

- **Repository baseline:** Checked out on `main` (`13546e2`), target solution verified against `sol` (`7e33abf`). Before recording, ensure a clean working tree on `main` (restore the currently unstaged formatting diff in `src/app/globals.css` with `git checkout -- src/app/globals.css`).
- **Database prerequisite (critical):** Run `npm run db:reset` on `main` **before** pressing Record so `prisma/dev.db` holds the original `Math.floor` invoice totals (`A01: 1980`, `A04: 1400`, `A05: 920`, `A08: 4051`). Never run `npm run db:seed` or `npm run db:reset` after editing `src/services/invoiceService.ts`, because `prisma/seed.ts` calls `buildInvoiceAmounts`.
- **Exact approved Goal text (confirm final Studio wording):** Combine the two approved sentences from your task brief and confirm the exact string in Studio, then paste that exact text identically into (1) a clean TextEdit note visible at recording start, (2) TaskRecorder `Task Description`, and (3) `Metadata.rtf` `Request` (never show `Metadata.rtf` on camera):
  - `Reconcile a billing application for Finance Operations where the checkout view, order API, and stored invoices disagree by 1–2 cents on discounted and taxed orders, by establishing a single source of truth for pricing and an audit-safe adjustment process. Deliver the unified billing logic, an idempotent backfill for existing records that leaves already-issued invoices untouched, updated billing views, and automated verification proving zero-cent discrepancy across all layers while keeping the external webhook contract intact.`
- **macOS & system settings:** Everything in English (macOS, Cursor, Chrome, terminal, voice). Turn on Do Not Disturb; hide personal accounts, bookmarks, and PII. Enable `Display the time with seconds` in the menu bar clock. Place Dock on the left or right (never bottom). Reset pointer size to minimum and default black/white colors (`System Settings → Accessibility → Display → Pointer`). Keep laptop plugged in with ample disk space; use an external mouse (disable built-in trackpad if helpful) and headset mic.
- **Required background apps:** Keep **Accessibility Inspector** running with its window closed via the red button (dot active in Dock; never Quit). Open **TaskRecorder** (3 green permissions, correct display, live green mic meter, `Used Apps` set strictly to **Cursor** and **Google Chrome**). Keep **Insightful** running if in Trial/Production.
- **App setup before REC:** Open **Cursor** (AI autocomplete / Cursor Tab **OFF**; deterministic TypeScript IntelliSense and Prettier **ON**) and **Google Chrome** (clean/guest profile, no bookmarks bar). Size both to **Fill** (never macOS Full Screen), keep them clean/empty, and **minimize** both before clicking Start Recording. Close Studio, Slack, guides, and any unrelated windows. Keep only the TextEdit Goal note visible behind TaskRecorder.
- **Live pacing & QC guardrails:** Always **minimize** the current app before switching to another (no overlapping windows). Pause ~1 second after each click by speaking a brief cue before typing or clicking again. Use `File → Save` in the `top-left menu bar` instead of `Cmd+S`. Keep fixed screen anchors: `top-left menu bar`, `Explorer sidebar on the left`, `main editor pane`, `integrated terminal at the bottom`, and `Chrome address bar at the top`. If you make a small typo, do not restart — use **Notice → Explain → Correct → Verify**.

### Card: Seeded orders pricing reference

#### EXPECT

- Use this table as a glanceable reference during Diagnose, Reconcile, and Verify (all values derived from `prisma/seed.ts` on `main` vs `sol`; do not read the table row by row on camera):

| Order | Status | Disc / Tax | Cart UI (`main`) | API (`main`) | Stored Invoice (`main`) | Canonical (`sol`) | Reconcile action |
|---|---|---|---:|---:|---:|---:|---|
| `A01` | `ISSUED` | 10% / 10% | $19.80 | $19.80 (`1980c`) | $19.80 (`1980c`) | $19.80 (`1980c`) | Unchanged |
| `A02` | `PENDING` | 0% / 8% | $86.40 | $86.40 (`8640c`) | $86.40 (`8640c`) | $86.40 (`8640c`) | Unchanged |
| `A03` | `DRAFT` | 20% / 5% | $84.00 | $84.00 (`8400c`) | $84.00 (`8400c`) | $84.00 (`8400c`) | Unchanged |
| `A04` | `ISSUED` | 15% / 10% | $14.00 | $13.98 (`1398c`) | $14.00 (`1400c`) | $13.99 (`1399c`) | Adjust `-1c` (net $13.99) |
| `A05` | `ISSUED` | 15% / 8.25% | $9.19 | $9.18 (`918c`) | $9.20 (`920c`) | $9.19 (`919c`) | Adjust `-1c` (net $9.19) |
| `A06` | `PENDING` | 12.5% / 7.5% | $32.89 | $32.89 (`3289c`) | $32.89 (`3289c`) | $32.90 (`3290c`) | Update in place (`3290c`) |
| `A07` | `DRAFT` | 15% / 8.5% | $2.74 | $2.73 (`273c`) | $2.74 (`274c`) | $2.73 (`273c`) | Update in place (`273c`) |
| `A08` | `ISSUED` | 7% / 9% | $40.51 | $40.52 (`4052c`) | $40.51 (`4051c`) | $40.50 (`4050c`) | Adjust `-1c` (net $40.50) |

---

## Phase: Introduction

### Card: Minimize TaskRecorder and introduce the problem

> Duration: 50s

#### ACTION: CLICK

- Target: Minimize button on `TaskRecorder` window
- Where: Top-left window control of TaskRecorder, leaving the TextEdit Goal document visible

#### SAY

Today I'm working on a **billing reconciliation task** for Finance Operations. On discounted and taxed orders, the storefront checkout summary, the order API, and stored invoices can disagree by one or two cents.

I'm starting from a seeded internal billing application with orders in **draft**, **pending**, and **issued** states, plus a passing baseline test suite. I'll use **Cursor** as my main workspace for code, database schema changes, backfill scripts, and automated tests, and **Google Chrome** to inspect the live Finance Ops views before and after reconciliation.

#### TALKING_POINTS

- Keep the TextEdit Goal note clearly visible for the first few seconds.
- Paraphrase naturally; do not read the Goal text word for word.

### Card: Outline the workflow and switch to Cursor

> Duration: 40s

#### SAY

My plan has four phases. First, I'll **diagnose** the live mismatch in Chrome and trace the three pricing paths in code. Second, I'll **unify pricing** onto one canonical integer-cent rule while keeping the external webhook contract intact. Third, I'll **reconcile historical data** with an append-only adjustment ledger and an idempotent backfill that never overwrites issued invoices. Finally, I'll **surface adjustments** in the API and UI and verify zero-cent parity with automated tests and live checks.

Let's get started. I'll minimize this notes window and switch to **Cursor** from the Dock.

#### ACTION: SWITCH_APP

- Target: Minimize `TextEdit`, then open `Cursor`
- Where: TextEdit top-left minimize button, then `Cursor` icon in the Dock

---

## Phase: Diagnose

### Card: Open the project folder in Cursor

> Duration: 30s

#### SAY

In Cursor's **top-left menu bar**, I'll click `File` and select `Open Folder...` to load the `ledgercart-billing` repository.

#### ACTION: CLICK

- Target: `File → Open Folder...` → select `ledgercart-billing`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Wait a brief beat after opening so the Explorer sidebar on the left populates cleanly.

### Card: Run the baseline test suite

> Duration: 50s

#### SAY

In Cursor's **top-left menu bar**, I'll open the integrated terminal via `Terminal → New Terminal`. Then, in the **integrated terminal at the bottom**, I'll run `npm test` to check our starting baseline. I expect the existing tests to pass because they cover clean round-number orders and the integer-cent webhook contract.

#### ACTION: OPEN_TERMINAL

- Target: `Terminal → New Terminal`
- Where: Top-left menu bar in Cursor

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING

- Vitest runs `tests/orderPricing.test.ts` and `tests/webhookContract.test.ts`.
- Baseline suites should be green even though fractional orders drift.

#### EXPECT

- 2 test files passed (`tests/orderPricing.test.ts`, `tests/webhookContract.test.ts`), 5 tests passed.

#### TALKING_POINTS

- Read the actual pass count aloud before moving on.

### Card: Start the local development server

> Duration: 45s

#### SAY

Next, in the **integrated terminal at the bottom**, I'll start the Next.js development server with `npm run dev` so we can inspect the live billing console in Chrome. I expect the app to become available on `http://localhost:3000`.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run dev
```

#### TALKING_POINTS: WHILE_WAITING

- Next.js starts on port 3000 backed by the seeded SQLite database `prisma/dev.db`.
- Once ready, I'll minimize Cursor and open Chrome to inspect the live discrepancies.

#### EXPECT

- Next.js prints `Ready` on `http://localhost:3000`.

#### TALKING_POINTS

- Confirm the server is ready before switching apps.

### Card: Inspect the Order Directory in Chrome

> Duration: 45s

#### SAY

Now I'll minimize **Cursor** and switch to **Google Chrome**. In **Chrome's address bar at the top**, I'll navigate to `http://localhost:3000` to inspect the Finance Ops Order Directory. I expect the round-number orders to match while several discounted and taxed orders disagree between API Total and Invoice Total.

#### ACTION: SWITCH_APP

- Target: Minimize `Cursor`, then open `Google Chrome`
- Where: Cursor top-left minimize button, then `Google Chrome` icon in the Dock

#### ACTION: OPEN_BROWSER

`http://localhost:3000`

- Where: Chrome address bar at the top

#### EXPECT

- `A01`–`A03` match (`$19.80`, `$86.40`, `$84.00`).
- `A04` (`$13.98` API vs `$14.00` Invoice), `A05` (`$9.18` vs `$9.20`), `A07` (`$2.73` vs `$2.74`), and `A08` (`$40.52` vs `$40.51`) show 1–2 cent drift.

#### TALKING_POINTS

- Point out clean round orders versus fractional orders without reading every cell.
- Note that `A06` (`$32.89` vs `$32.89`) looks fine on the surface even though its underlying rounding is also off.

### Card: Inspect order A05 across all three billing surfaces

> Duration: 50s

#### SAY

In Chrome's **Order Directory**, I'll click `Inspect` on the right side of row **A05** to compare all three billing surfaces side by side. I expect the Cart UI, Order API, and Stored Invoice to show three different totals for the exact same three line items.

#### ACTION: CLICK

- Target: `Inspect` on row `A05`
- Where: Chrome, Order Directory table, right side of row `A05`

#### EXPECT

| Surface | Expected total |
|---|---:|
| Cart UI Summary | $9.19 |
| Order API & Webhook | $9.18 (`totalCents: 918`) |
| Stored Invoice (`ISSUED`) | $9.20 (`920 cents`) |

#### TALKING_POINTS

- Compare actual rendered values aloud; call out the 2-cent spread if confirmed.
- Highlight the Webhook Payload JSON showing integer cents (`subtotalCents`, `discountCents`, `taxCents`, `totalCents`) — that external contract must stay intact.
- Note that `INV-A05` is already `ISSUED`, so we cannot overwrite its stored row.

### Card: Spot-check order A04 and return to Cursor

> Duration: 40s

#### SAY

Let's quickly check one more issued order. In **Chrome's address bar at the top**, I'll open `http://localhost:3000/orders/A04` to confirm whether the same pattern appears on a different tax rate.

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A04`

- Where: Chrome address bar at the top

#### EXPECT

- Cart UI: `$14.00`, Order API: `$13.98` (`1398c`), Stored Invoice (`ISSUED`): `$14.00` (`1400c`).

#### TALKING_POINTS

- Confirm the mismatch on `A04`, then minimize Chrome and switch back to Cursor to inspect the three pricing implementations.

#### ACTION: SWITCH_APP

- Target: Minimize `Google Chrome`, then open `Cursor`
- Where: Chrome top-left minimize button, then `Cursor` icon in the Dock

### Card: Inspect browser float math in cartMath.ts

> Duration: 50s

#### SAY

Back in Cursor, in the **Explorer sidebar on the left**, I'll open `src/lib/formatters/cartMath.ts` to inspect how the storefront Cart UI computes totals. In the **main editor pane**, let's focus on `calculateCartDisplay`.

#### ACTION: OPEN_FILE

`src/lib/formatters/cartMath.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/lib/formatters/cartMath.ts`
- Target: `calculateCartDisplay`
- Lines: 22-30

```ts {2,6-9} startLine=22
  const subtotal = items.reduce((sum, item) => {
    const unitPriceDollars = item.unitPriceCents / 100;
    return sum + unitPriceDollars * item.quantity;
  }, 0);

  const discounted = subtotal * (1 - discountPercent / 100);
  const discount = subtotal - discounted;
  const total = discounted * (1 + taxRatePercent / 100);
  const tax = total - discounted;
```

#### TALKING_POINTS

- Root cause #1: divides cents into floating-point dollars before applying discount and tax.
- Intermediate values are never rounded to integer cents; rounding only happens during string formatting via `toFixed(2)`.

### Card: Inspect per-line rounding in orderPricing.ts

> Duration: 50s

#### SAY

Next, in the **Explorer sidebar on the left**, I'll open `src/services/orderPricing.ts` to check how the Order API calculates totals. In the **main editor pane**, look at the loop inside `calculateOrderApiTotals`.

#### ACTION: OPEN_FILE

`src/services/orderPricing.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/services/orderPricing.ts`
- Target: `calculateOrderApiTotals`
- Lines: 23-34

```ts {3,5} startLine=23
  for (const item of items) {
    const lineSubtotal = item.unitPriceCents * item.quantity;
    const lineDiscount = Math.round(lineSubtotal * (discountPercent / 100));
    const lineNet = lineSubtotal - lineDiscount;
    const lineTax = Math.round(lineNet * (taxRatePercent / 100));
    const lineTotal = lineNet + lineTax;

    subtotalCents += lineSubtotal;
    discountCents += lineDiscount;
    taxCents += lineTax;
    totalCents += lineTotal;
  }
```

#### TALKING_POINTS

- Root cause #2: rounds discount and tax independently on every line item.
- On `A05` (three `333c` lines), each line loses a fraction of a cent on tax, pulling the API total down to `918c`.

### Card: Inspect truncation in invoiceService.ts

> Duration: 50s

#### SAY

Now, in the **Explorer sidebar on the left**, I'll open `src/services/invoiceService.ts` to inspect how stored invoices are generated. In the **main editor pane**, look at `buildInvoiceAmounts`.

#### ACTION: OPEN_FILE

`src/services/invoiceService.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/services/invoiceService.ts`
- Target: `buildInvoiceAmounts`
- Lines: 20-27

```ts {5,7} startLine=20
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.floor(subtotalCents * (discountPercent / 100));
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.floor(netCents * (taxRatePercent / 100));
  const totalCents = netCents + taxCents;
```

#### TALKING_POINTS

- Root cause #3: calculates at the order level in cents, but truncates with `Math.floor`.
- On `A05`, truncating the `149.85c` discount to `149c` inflates net and pushes the stored invoice up to `920c`.

### Card: Inspect the webhook contract and seed dependency

> Duration: 50s

#### SAY

Before writing code, let's check our main external constraint. In the **Explorer sidebar on the left**, I'll open `src/webhooks/orderWebhook.ts`. Notice `assertIntegerCents` throws a `RangeError` if any total is not an integer. That rules out floating-point API totals and anchors our entire design in integer cents.

#### ACTION: OPEN_FILE

`src/webhooks/orderWebhook.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/webhooks/orderWebhook.ts`
- Target: `assertIntegerCents` and `buildOrderWebhookPayload`
- Lines: 25-48

```ts {2-3,18-21} startLine=25
function assertIntegerCents(field: string, value: number): number {
  if (!Number.isInteger(value)) {
    throw new RangeError(`Webhook field ${field} must be an integer number of cents`);
  }
  return value;
}

export function buildOrderWebhookPayload(
  order: OrderWebhookSource,
  totals: OrderWebhookTotals,
  timestamp: Date = new Date()
): OrderWebhookPayload {
  return {
    event: "order.calculated",
    orderId: order.id,
    status: order.status,
    currency: "USD",
    totalCents: assertIntegerCents("totalCents", totals.totalCents),
    subtotalCents: assertIntegerCents("subtotalCents", totals.subtotalCents),
    discountCents: assertIntegerCents("discountCents", totals.discountCents),
    taxCents: assertIntegerCents("taxCents", totals.taxCents),
    timestamp: timestamp.toISOString(),
  };
}
```

#### TALKING_POINTS

- Three conflicting policies identified: browser dollar floats, per-line API rounding, and order-level invoice truncation.
- Also note `prisma/seed.ts` imports `buildInvoiceAmounts`, so once we fix invoice math we must never reseed or reset the database — we want to reconcile the existing historical rows in place.

---

## Phase: Unify pricing

### Card: Decision 1 — Choose order-level rounding

> Duration: 45s

#### SAY

That brings us to **Phase 2: unifying pricing**, and our **first judgment call**: should rounding happen **per line item** or at the **order level**?

Rounding per line makes item-level breakdowns simpler if we ever split invoices line by line, but rounding each item independently compounds rounding error across multi-item carts — exactly what pushed order `A05` down by a cent.

Instead, I'll **round at the order level** in integer cents: sum every line's integer cents first, round the order discount once with `Math.round`, subtract to get net cents, and round tax once on that net amount. This decision locks in the exact canonical target that will drive our historical reconciliation later.

### Card: Create canonicalPricing.ts and define its interfaces

> Duration: 55s

#### SAY

In the **Explorer sidebar on the left**, inside `src/lib`, I'll create a new folder named `pricing` and a new file named `canonicalPricing.ts`. In the **main editor pane**, I'll start by defining the shared `PricingLineItem` and `CanonicalTotals` interfaces.

#### ACTION: CREATE_FOLDER

`src/lib/pricing`

- Where: Explorer sidebar on the left, inside `src/lib`

#### ACTION: CREATE_FILE

`src/lib/pricing/canonicalPricing.ts`

- Where: Explorer sidebar on the left, inside `src/lib/pricing`

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Top of new file
- Lines: 1-11

```ts startLine=1
export interface PricingLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface CanonicalTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}
```

#### TALKING_POINTS

- Keep all monetary fields explicitly named in integer cents.
- Shared types prevent drift across UI, API, and invoice layers.

### Card: Add the function signature and integer subtotal

> Duration: 45s

#### SAY

Below the interfaces in the **main editor pane**, I'll add `calculateCanonicalTotals` and compute `subtotalCents` by summing integer cents across all items before any discount or tax runs.

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Below `CanonicalTotals`
- Lines: 13-21

```ts startLine=13
export function calculateCanonicalTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CanonicalTotals {
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
```

#### TALKING_POINTS

- Pure integer multiplication: unit price cents times quantity.
- No conversion to floating-point dollars.

### Card: Compute order-level discount and tax

> Duration: 45s

#### SAY

Right below `subtotalCents` in the **main editor pane**, I'll calculate `discountCents` once at the order level, subtract it to get `netCents`, and compute `taxCents` on the discounted net amount.

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Immediately after `subtotalCents`
- Lines: 22-24

```ts startLine=22
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.round((netCents * taxRatePercent) / 100);
```

#### TALKING_POINTS

- One `Math.round` for discount, one `Math.round` for tax on post-discount net.
- Rates are standard JS numbers (fine for these percentage inputs, without claiming arbitrary-precision decimal arithmetic).

### Card: Return canonical totals and save canonicalPricing.ts

> Duration: 45s

#### SAY

At the bottom of `calculateCanonicalTotals` in the **main editor pane**, I'll return the four cent totals, then save the file from the **top-left menu bar** via `File → Save`.

#### CODE: APPEND

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: After `taxCents`, closing `calculateCanonicalTotals`
- Lines: 26-32

```ts startLine=26
  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: netCents + taxCents,
  };
}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Every returned value is an integer number of cents, matching the webhook contract.

### Card: Decision 2 — Share canonical math with the frontend

> Duration: 45s

#### SAY

Before updating the storefront view, here is our **second judgment call**: how should the frontend get its cart totals?

One option is to remove client-side calculation completely and rely only on server-passed totals. That guarantees parity on page load, but it would require a server round-trip whenever cart items or discounts change interactively.

Instead, because `calculateCanonicalTotals` is pure TypeScript with zero server dependencies, I'll **share it directly in `cartMath.ts`**. That keeps instant client feedback while completely eliminating the separate browser float math.

### Card: Update imports and summary types in cartMath.ts

> Duration: 50s

#### SAY

In the **Explorer sidebar on the left**, I'll switch back to `src/lib/formatters/cartMath.ts`. In the **main editor pane**, I'll import `formatCents` and `calculateCanonicalTotals` at the top, and update `CartDisplaySummary` to expose integer-cent fields instead of float dollar fields.

#### ACTION: OPEN_FILE

`src/lib/formatters/cartMath.ts`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/lib/formatters/cartMath.ts`
- Target: Top of file, before `export interface CartLineItem`
- Lines: 1-2

```ts startLine=1
import { formatCents } from "@/lib/formatters/currency";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
```

#### CODE: REPLACE

- File: `src/lib/formatters/cartMath.ts`
- Target: Inside `CartDisplaySummary`, replace `subtotal: number; discount: number; tax: number; total: number;`
- Lines: 10-13

```ts startLine=10
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
```

#### TALKING_POINTS

- `CartSummary.tsx` only reads the `*Formatted` strings, so the component stays compatible.
- Exposing `*Cents` lets automated tests verify exact integer parity directly.

### Card: Delegate calculateCartDisplay to canonical totals and save

> Duration: 55s

#### SAY

Now, inside `calculateCartDisplay` in the **main editor pane**, I'll replace the floating-point dollar math with a single call to `calculateCanonicalTotals` and format each field with `formatCents`, then save from the **top-left menu bar**.

#### CODE: REPLACE

- File: `src/lib/formatters/cartMath.ts`
- Target: Body of `calculateCartDisplay` (replacing `subtotal` through the `return` block)
- Lines: 25-33

```ts startLine=25
  const totals = calculateCanonicalTotals(items, discountPercent, taxRatePercent);

  return {
    ...totals,
    subtotalFormatted: formatCents(totals.subtotalCents),
    discountFormatted: formatCents(totals.discountCents),
    taxFormatted: formatCents(totals.taxCents),
    totalFormatted: formatCents(totals.totalCents),
  };
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Browser float math is gone; UI display now uses the exact same integer-cent policy.

### Card: Update imports and types in orderPricing.ts

> Duration: 45s

#### SAY

Next, in the **Explorer sidebar on the left**, I'll open `src/services/orderPricing.ts`. In the **main editor pane**, I'll replace the duplicated local interfaces at the top with imports and type re-exports from `canonicalPricing.ts` so existing callers keep working without signature changes.

#### ACTION: OPEN_FILE

`src/services/orderPricing.ts`

- Where: Explorer sidebar on the left

#### CODE: REPLACE

- File: `src/services/orderPricing.ts`
- Target: Lines 1-11 (replacing local `PricingLineItem` and `OrderApiTotals` interfaces)
- Lines: 1-8

```ts startLine=1
import {
  calculateCanonicalTotals,
  type CanonicalTotals,
  type PricingLineItem,
} from "@/lib/pricing/canonicalPricing";

export type { PricingLineItem };
export type OrderApiTotals = CanonicalTotals;
```

#### TALKING_POINTS

- Re-exporting `PricingLineItem` and aliasing `OrderApiTotals` avoids breaking API routes or `OrderApiPreview.tsx`.

### Card: Delegate calculateOrderApiTotals and save

> Duration: 40s

#### SAY

Inside `calculateOrderApiTotals` in the **main editor pane**, I'll replace the per-line rounding loop with a single delegation call to `calculateCanonicalTotals`, and save via `File → Save` in the **top-left menu bar**.

#### CODE: REPLACE

- File: `src/services/orderPricing.ts`
- Target: Body of `calculateOrderApiTotals` (replacing the `for` loop and return object)
- Lines: 15-15

```ts startLine=15
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Removes per-line rounding drift while keeping integer-cent webhook totals intact.

### Card: Refactor invoiceService.ts to use canonical totals

> Duration: 50s

#### SAY

Now, in the **Explorer sidebar on the left**, I'll open `src/services/invoiceService.ts`. In the **main editor pane**, I'll import `calculateCanonicalTotals` at the top, replace the `Math.floor` body inside `buildInvoiceAmounts`, and save from the **top-left menu bar**.

#### ACTION: OPEN_FILE

`src/services/invoiceService.ts`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/services/invoiceService.ts`
- Target: Immediately after `import { prisma } from "@/lib/prisma";`
- Lines: 2-2

```ts startLine=2
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
```

#### CODE: REPLACE

- File: `src/services/invoiceService.ts`
- Target: Body of `buildInvoiceAmounts` (replacing `subtotalCents` through the `return` block)
- Lines: 21-21

```ts startLine=21
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- New invoices now use the canonical rule automatically.
- Existing historical invoices in `prisma/dev.db` still hold the old truncated totals until we reconcile them in Phase 3.

### Card: Verify baseline tests after unifying pricing

> Duration: 50s

#### SAY

Before evolving the schema, let's check our work so far. In the **integrated terminal at the bottom**, I'll open a second terminal tab via the `+` button so the dev server keeps running, and run `npm test`. I expect all five baseline tests to pass, confirming no regression on round-number orders or the webhook contract.

#### ACTION: OPEN_TERMINAL

- Target: `+` (New Terminal) button
- Where: Top-right toolbar of the integrated terminal at the bottom

#### ACTION: RUN_COMMAND

- Where: New integrated terminal tab at the bottom

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING

- Verifies `orderPricing.test.ts` and `webhookContract.test.ts` against the new canonical engine.
- Confirms all webhook payload fields remain integer cents.

#### EXPECT

- 2 test files passed, 5 tests passed.

#### TALKING_POINTS

- Confirm the actual test output aloud before moving to Phase 3.

---

## Phase: Reconcile historical data

### Card: Decision 3 — Preserve issued invoices with an adjustment ledger

> Duration: 50s

#### SAY

Now we move to **Phase 3: reconciling historical data**, starting with our **third judgment call**: how should we reconcile invoices that are already **ISSUED**?

The tempting shortcut is to run a blanket `UPDATE` on every invoice row in SQLite. In production finance, mutating an issued invoice breaks audit trails, customer statements, and tax reporting — even for a one-cent difference.

Instead, I'll split the behavior by status. Mutable **DRAFT** and **PENDING** invoices get updated in place to match canonical totals. Already **ISSUED** invoices stay untouched, and we record an **append-only `ReconciliationAdjustment`** row so that the original stored total plus its adjustments equals the canonical total.

### Card: Add the adjustments relation to Invoice in schema.prisma

> Duration: 40s

#### SAY

In the **Explorer sidebar on the left**, I'll open `prisma/schema.prisma`. Inside `model Invoice` in the **main editor pane**, I'll add the `adjustments` relation field right after `issuedAt`.

#### ACTION: OPEN_FILE

`prisma/schema.prisma`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `prisma/schema.prisma`
- Target: Inside `model Invoice`, after `issuedAt DateTime?`
- Lines: 50-50

```prisma startLine=50
  adjustments   ReconciliationAdjustment[]
```

#### TALKING_POINTS

- Links each invoice to zero or more append-only adjustment entries.

### Card: Add the ReconciliationAdjustment model and save

> Duration: 55s

#### SAY

At the bottom of `prisma/schema.prisma` in the **main editor pane**, I'll define `model ReconciliationAdjustment` with a foreign key to `Invoice`, a signed integer `amountCents`, a `reason`, a unique `idempotencyKey`, and a timestamp, then save from the **top-left menu bar**.

#### CODE: APPEND

- File: `prisma/schema.prisma`
- Target: Bottom of `prisma/schema.prisma`, after `model Invoice`
- Lines: 53-61

```prisma startLine=53
model ReconciliationAdjustment {
  id             String   @id @default(cuid())
  invoiceId      String
  invoice        Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  amountCents    Int
  reason         String
  idempotencyKey String   @unique
  createdAt      DateTime @default(now())
}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Signed `amountCents` supports both negative credits (`-1c`) and positive adjustments.
- `@unique` on `idempotencyKey` enforces duplicate protection at the database layer.

### Card: Push the schema non-destructively

> Duration: 50s

#### SAY

In the **integrated terminal at the bottom**, I'll run `npm run db:push` to add the `ReconciliationAdjustment` table to SQLite without touching any existing order or invoice rows. I expect Prisma to sync the schema cleanly with zero data loss.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:push
```

#### TALKING_POINTS: WHILE_WAITING

- Additive table change preserves all 8 seeded orders and original `Math.floor` invoices.
- Never run `db:reset` here, because reseeding now would erase the historical discrepancy we need to reconcile.

#### EXPECT

- Prisma reports the SQLite database is now in sync with `prisma/schema.prisma`.

#### TALKING_POINTS

- Verify Prisma finished without errors or reset prompts.

### Card: Regenerate the Prisma client

> Duration: 40s

#### SAY

Next, in the **integrated terminal at the bottom**, I'll run `npm run db:generate` to make sure the generated Prisma Client TypeScript types include `ReconciliationAdjustment` and `invoice.adjustments`.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:generate
```

#### TALKING_POINTS: WHILE_WAITING

- Regenerates `@prisma/client` so our backfill script, API route, and tests get full type safety.

#### EXPECT

- Prisma prints `Generated Prisma Client` cleanly.

#### TALKING_POINTS

- Confirm generation succeeded before writing the backfill script.

### Card: Decision 4 — Guarantee backfill idempotency

> Duration: 50s

#### SAY

Before writing the backfill script, here is our **fourth judgment call**: how should we guarantee **idempotency** when the reconciliation script is re-run?

Adding a simple boolean `reconciled` flag on `Invoice` is fragile — it only records that a script ran once, without checking whether the current ledger balance actually matches the canonical total, especially if another adjustment is ever added later.

Instead, I'll compute the **net-balance delta** — `canonical.totalCents - (invoice.totalCents + existingAdj)` — skip whenever the delta is zero, and pair that with a deterministic `idempotencyKey` (`reconcile:${invoice.id}`). Sequential retries safely become no-ops, and the unique key prevents duplicate rows at the database level, though concurrent runners would need transaction locking if we ever ran multiple workers in parallel.

### Card: Create reconcileInvoices.ts and query orders

> Duration: 50s

#### SAY

In the **Explorer sidebar on the left**, inside `prisma`, I'll create a new file named `reconcileInvoices.ts`. In the **main editor pane**, I'll import `PrismaClient` and `calculateCanonicalTotals`, and start `reconcileAllInvoices` by loading all orders with their items, invoices, and existing adjustments in ascending order.

#### ACTION: CREATE_FILE

`prisma/reconcileInvoices.ts`

- Where: Explorer sidebar on the left, inside `prisma`

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Top of new file
- Lines: 1-8

```ts startLine=1
import { PrismaClient } from "@prisma/client";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";

export async function reconcileAllInvoices(db: PrismaClient) {
  const orders = await db.order.findMany({
    include: { items: true, invoice: { include: { adjustments: true } } },
    orderBy: { id: "asc" },
  });
```

#### TALKING_POINTS

- Accepts `db: PrismaClient` as a parameter so both the CLI and Vitest can invoke the exact same function.
- `orderBy: { id: "asc" }` keeps changed order IDs deterministic.

### Card: Initialize tracking arrays and compute canonical totals

> Duration: 50s

#### SAY

Inside `reconcileAllInvoices` in the **main editor pane**, I'll initialize `updated` and `adjusted` arrays to track changed order IDs, iterate over each order, skip any order without an invoice, and calculate its canonical totals.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Inside `reconcileAllInvoices`, after the `orders` query
- Lines: 10-21

```ts startLine=10
  const updated: string[] = [];
  const adjusted: string[] = [];

  for (const order of orders) {
    const invoice = order.invoice;
    if (!invoice) continue;

    const canonical = calculateCanonicalTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent
    );
```

#### TALKING_POINTS

- Returning changed order IDs makes every run auditable and easy to verify in tests.

### Card: Update mutable DRAFT and PENDING invoices in place

> Duration: 55s

#### SAY

Right below `canonical` in the **main editor pane**, I'll handle non-issued invoices. If the invoice status is not `ISSUED`, I'll check whether discount, tax, or total differs from canonical; if so, I'll update the invoice in place and record the order ID in `updated`.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Inside the `for (const order of orders)` loop, after `canonical`
- Lines: 23-34

```ts startLine=23
    if (invoice.status !== "ISSUED") {
      const hasDiff =
        invoice.discountCents !== canonical.discountCents ||
        invoice.taxCents !== canonical.taxCents ||
        invoice.totalCents !== canonical.totalCents;

      if (hasDiff) {
        await db.invoice.update({ where: { id: invoice.id }, data: canonical });
        updated.push(order.id);
      }
      continue;
    }
```

#### TALKING_POINTS

- Only updates rows that actually differ, keeping `A02` and `A03` untouched.
- Checking component fields (`discountCents`, `taxCents`, `totalCents`) ensures subtotal/discount/tax stay consistent too.

### Card: Compute existing adjustments and net-balance delta

> Duration: 45s

#### SAY

Next, for **ISSUED** invoices in the **main editor pane**, I'll sum any prior adjustments attached to the invoice, compute the remaining net-balance `delta`, and skip the invoice if `delta` is zero.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Inside the `for` loop, after the `if (invoice.status !== "ISSUED")` block
- Lines: 36-41

```ts startLine=36
    const existingAdj = invoice.adjustments.reduce(
      (sum, a) => sum + a.amountCents,
      0
    );
    const delta = canonical.totalCents - (invoice.totalCents + existingAdj);
    if (delta === 0) continue;
```

#### TALKING_POINTS

- `delta === 0` skips already-exact issued invoices (`A01`) and already-reconciled invoices on subsequent runs.
- Original `invoice.totalCents` is never modified.

### Card: Create the adjustment record and return results

> Duration: 55s

#### SAY

Still inside the loop in the **main editor pane**, when `delta` is non-zero I'll insert a `ReconciliationAdjustment` row with our deterministic `idempotencyKey`, push `order.id` to `adjusted`, and return both arrays at the end of `reconcileAllInvoices`.

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: After `if (delta === 0) continue;`, closing the loop and `reconcileAllInvoices`
- Lines: 43-55

```ts startLine=43
    await db.reconciliationAdjustment.create({
      data: {
        invoiceId: invoice.id,
        amountCents: delta,
        reason: "Canonical rounding reconciliation",
        idempotencyKey: `reconcile:${invoice.id}`,
      },
    });
    adjusted.push(order.id);
  }

  return { updated, adjusted };
}
```

#### TALKING_POINTS

- Deterministic `reconcile:${invoice.id}` key prevents duplicate adjustment inserts at the DB constraint level.

### Card: Add the CLI entry point and save reconcileInvoices.ts

> Duration: 45s

#### SAY

At the bottom of `prisma/reconcileInvoices.ts` in the **main editor pane**, I'll add a CLI entry-point guard so running the file directly executes the backfill and logs the result, while importing it from Vitest won't trigger side effects. Then I'll save from the **top-left menu bar**.

#### CODE: APPEND

- File: `prisma/reconcileInvoices.ts`
- Target: Bottom of `prisma/reconcileInvoices.ts`, after `reconcileAllInvoices`
- Lines: 57-62

```ts startLine=57
if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  const prisma = new PrismaClient();
  reconcileAllInvoices(prisma)
    .then((res) => console.log("Reconciliation result:", res))
    .finally(() => prisma.$disconnect());
}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Always disconnects `PrismaClient` in `finally`.

### Card: Register the db:reconcile script in package.json

> Duration: 40s

#### SAY

Now, in the **Explorer sidebar on the left**, I'll open `package.json`. In the **main editor pane**, right after `db:seed`, I'll add the `db:reconcile` script and save via `File → Save` in the **top-left menu bar**.

#### ACTION: OPEN_FILE

`package.json`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `package.json`
- Target: Inside `"scripts"`, immediately after `"db:seed": "tsx prisma/seed.ts",`
- Lines: 17-17

```json startLine=17
    "db:reconcile": "tsx prisma/reconcileInvoices.ts",
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Mirrors `db:seed` using `tsx` so Finance Ops or engineers can run reconciliation cleanly with `npm run db:reconcile`.

### Card: Run the backfill for the first time

> Duration: 55s

#### SAY

In the **integrated terminal at the bottom**, I'll run `npm run db:reconcile` for the first time. I expect mutable orders `A06` and `A07` to be updated in place, issued orders `A04`, `A05`, and `A08` to receive negative one-cent adjustments, and round-number orders `A01`, `A02`, and `A03` to be skipped.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:reconcile
```

#### TALKING_POINTS: WHILE_WAITING

- Computes canonical totals for all 8 orders against the stored `Math.floor` invoices.
- Leaves original issued totals untouched while appending adjustment entries.

#### EXPECT

```text
Reconciliation result: { updated: [ 'A06', 'A07' ], adjusted: [ 'A04', 'A05', 'A08' ] }
```

#### TALKING_POINTS

- Read the actual `updated` and `adjusted` order IDs aloud and compare them with the prediction.

### Card: Re-run the backfill to verify idempotency

> Duration: 45s

#### SAY

Now, in the **integrated terminal at the bottom**, I'll run `npm run db:reconcile` a second time. Because mutable invoices now match canonical totals and issued invoices now have a zero remaining delta, I expect both arrays to come back empty.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm run db:reconcile
```

#### TALKING_POINTS: WHILE_WAITING

- Confirms sequential retries create zero duplicate adjustments and make zero redundant updates.
- Note that the unique key blocks duplicate records at the DB level; concurrent simultaneous runs would still fail on constraint violation rather than silently merging.

#### EXPECT

```text
Reconciliation result: { updated: [], adjusted: [] }
```

#### TALKING_POINTS

- Inspect the actual arrays aloud; if non-empty, investigate which order still has a non-zero delta before continuing.

---

## Phase: Surface & verify

### Card: Include adjustments in the order detail API

> Duration: 45s

#### SAY

Now we move to **Phase 4: surfacing adjustments and verifying end to end**. In the **Explorer sidebar on the left**, I'll open `src/app/api/orders/[id]/route.ts`. In the **main editor pane**, I'll expand `invoice: true` to include its `adjustments` relation so API consumers can inspect the full audit trail while the webhook payload stays untouched, then save from the **top-left menu bar**.

#### ACTION: OPEN_FILE

`src/app/api/orders/[id]/route.ts`

- Where: Explorer sidebar on the left

#### CODE: REPLACE

- File: `src/app/api/orders/[id]/route.ts`
- Target: Inside `prisma.order.findUnique` `include` block, replace `invoice: true,`
- Lines: 22-26

```ts startLine=22
        invoice: {
          include: {
            adjustments: true,
          },
        },
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Adds `invoice.adjustments` to `GET /api/orders/[id]` without changing `totals` or the `webhook` contract.

### Card: Import Alert and load adjustments in the order detail page

> Duration: 50s

#### SAY

Next, in the **Explorer sidebar on the left**, I'll open `src/app/orders/[id]/page.tsx`. In the **main editor pane**, I'll import the `Alert` components at the top and update the Prisma query so the order detail page loads `invoice.adjustments`.

#### ACTION: OPEN_FILE

`src/app/orders/[id]/page.tsx`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Immediately after `import { StatusBadge } from "@/components/StatusBadge";`
- Lines: 18-18

```tsx startLine=18
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
```

#### CODE: REPLACE

- File: `src/app/orders/[id]/page.tsx`
- Target: Inside `prisma.order.findUnique` `include` block, replace `invoice: true,`
- Lines: 56-60

```tsx startLine=56
      invoice: {
        include: {
          adjustments: true,
        },
      },
```

#### TALKING_POINTS

- Reuses the existing `Alert` UI component (`variant="success"`) already in the design system.

### Card: Compute adjustment total and net balance in page.tsx

> Duration: 45s

#### SAY

Scrolling down to the **Stored Invoice** card in the **main editor pane**, right between the `Invoice Total` section and the `Invoice Metadata` box, I'll check if `order.invoice.adjustments` is non-empty and calculate `adjTotal` and `netTotal`.

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Between the `Invoice Total` closing `</div>` and the `Invoice Metadata` `<div>`
- Lines: 315-321

```tsx startLine=315
                {order.invoice.adjustments.length > 0 ? (() => {
                  const adjTotal = order.invoice.adjustments.reduce(
                    (s, a) => s + a.amountCents,
                    0
                  );
                  const netTotal = order.invoice.totalCents + adjTotal;
                  return (
```

#### TALKING_POINTS

- Keeps the original `Invoice Total` untouched above so Finance Ops sees both the issued amount and the reconciled net balance.

### Card: Render the reconciliation Alert and save page.tsx

> Duration: 50s

#### SAY

Completing that block in the **main editor pane**, I'll render a success `Alert` showing the signed adjustment amount and the reconciled net total in both dollars and cents, then save via `File → Save` in the **top-left menu bar**.

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Immediately after `return (` inside the adjustments block
- Lines: 322-332

```tsx startLine=322
                    <Alert variant="success">
                      <AlertTitle>
                        Reconciliation Adjustment: {adjTotal > 0 ? "+" : ""}
                        {formatCents(adjTotal)} ({adjTotal}c)
                      </AlertTitle>
                      <AlertDescription>
                        Reconciled Net Total: {formatCents(netTotal)} ({netTotal}c)
                      </AlertDescription>
                    </Alert>
                  );
                })() : null}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- `formatCents(-1)` outputs `-$0.01`, so negative credits display cleanly without a double sign, while positive deltas get an explicit `+`.
- Orders with no adjustments (`A01`, `A06`, `A07`) render no alert banner.

### Card: Create reconciliation.test.ts with imports and teardown

> Duration: 50s

#### SAY

Now let's prove all invariants with automated tests. In the **Explorer sidebar on the left**, inside `tests`, I'll create `reconciliation.test.ts`. In the **main editor pane**, I'll add imports for all four pricing surfaces, the webhook builder, and `reconcileAllInvoices`, plus a `PrismaClient` instance with an `afterAll` disconnect hook.

#### ACTION: CREATE_FILE

`tests/reconciliation.test.ts`

- Where: Explorer sidebar on the left, inside `tests`

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Top of new file
- Lines: 1-14

```ts startLine=1
import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});
```

#### TALKING_POINTS

- Tests all four calculation entry points plus the database reconciliation state in one suite.

### Card: Add the five fractional pricing test cases

> Duration: 60s

#### SAY

Below `afterAll` in the **main editor pane**, I'll start the `Pricing reconciliation & immutability` test suite and add our first test covering the five fractional pricing cases that previously drifted across layers.

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Below `afterAll`
- Lines: 16-24

```ts startLine=16
describe("Pricing reconciliation & immutability", () => {
  it("matches UI, API, Invoice, and Webhook to 0 cents on fractional orders", () => {
    const cases = [
      { items: [{ unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }], disc: 15, tax: 10, expected: 1399 },
      { items: [{ unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }], disc: 15, tax: 8.25, expected: 919 },
      { items: [{ unitPriceCents: 1999, quantity: 1 }, { unitPriceCents: 749, quantity: 2 }], disc: 12.5, tax: 7.5, expected: 3290 },
      { items: [{ unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }], disc: 15, tax: 8.5, expected: 273 },
      { items: [{ unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }], disc: 7, tax: 9, expected: 4050 },
    ];
```

#### TALKING_POINTS

- Use in-file `Cmd+C`/`Cmd+V` to duplicate `{ unitPriceCents: ..., quantity: 1 }` entries smoothly while keeping narration going.
- These five cases mirror orders `A04` through `A08` with their exact fractional prices and tax/discount rates.

### Card: Assert zero-cent cross-layer parity for every case

> Duration: 50s

#### SAY

Inside the first test in the **main editor pane**, I'll loop over each case, compute totals through `calculateCanonicalTotals`, `calculateCartDisplay`, `calculateOrderApiTotals`, `buildInvoiceAmounts`, and `buildOrderWebhookPayload`, and assert every single layer equals `c.expected`.

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Inside the first `it` block, after `cases`
- Lines: 26-39

```ts startLine=26
    for (const c of cases) {
      const canonical = calculateCanonicalTotals(c.items, c.disc, c.tax);
      const cart = calculateCartDisplay(c.items, c.disc, c.tax);
      const api = calculateOrderApiTotals(c.items, c.disc, c.tax);
      const inv = buildInvoiceAmounts(c.items, c.disc, c.tax);
      const webhook = buildOrderWebhookPayload({ id: "A99", status: "DRAFT" }, api);

      expect(canonical.totalCents).toBe(c.expected);
      expect(cart.totalCents).toBe(canonical.totalCents);
      expect(api.totalCents).toBe(canonical.totalCents);
      expect(inv.totalCents).toBe(canonical.totalCents);
      expect(webhook.totalCents).toBe(canonical.totalCents);
    }
  });
```

#### TALKING_POINTS

- Proves zero-cent discrepancy across UI, API, Invoice, and integer-cent Webhook simultaneously.

### Card: Add the historical reconciliation query and immutable baseline

> Duration: 50s

#### SAY

Next in the **main editor pane**, I'll add our second test to verify the reconciled SQLite database. I'll load all orders with their items and invoice adjustments, and define `immutableOriginals` capturing the four original issued totals (`A01`, `A04`, `A05`, and `A08`) that must never have been overwritten.

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Inside `describe`, after the first `it` block
- Lines: 41-52

```ts startLine=41
  it("enforces zero-cent reconciliation, ISSUED immutability, and backfill idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
      orderBy: { id: "asc" },
    });

    const immutableOriginals: Record<string, number> = {
      A01: 1980,
      A04: 1400,
      A05: 920,
      A08: 4051,
    };
```

#### TALKING_POINTS

- Locks in the original issued amounts so any accidental overwrite fails immediately.
- Depends on the database having been seeded on `main` and reconciled via `npm run db:reconcile`.

### Card: Assert immutability and net-balance parity per order

> Duration: 55s

#### SAY

Below `immutableOriginals` in the **main editor pane**, I'll loop over every order: for `ISSUED` invoices I'll assert the stored `totalCents` still equals the immutable original and `totalCents + adjSum` equals `canonical.totalCents`; for `DRAFT` and `PENDING` invoices I'll assert `totalCents` matches canonical directly with zero adjustments.

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Inside the second `it` block, after `immutableOriginals`
- Lines: 54-66

```ts startLine=54
    for (const order of orders) {
      const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent);
      const invoice = order.invoice!;
      const adjSum = invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);

      if (invoice.status === "ISSUED") {
        expect(invoice.totalCents).toBe(immutableOriginals[order.id]);
        expect(invoice.totalCents + adjSum).toBe(canonical.totalCents);
      } else {
        expect(invoice.totalCents).toBe(canonical.totalCents);
        expect(invoice.adjustments).toHaveLength(0);
      }
    }
```

#### TALKING_POINTS

- Enforces both halves of the accounting invariant across all 8 seeded orders.

### Card: Assert backfill idempotency and save reconciliation.test.ts

> Duration: 45s

#### SAY

At the end of the second test in the **main editor pane**, I'll invoke `reconcileAllInvoices(prisma)` directly and assert both `updated` and `adjusted` return empty arrays, then save from the **top-left menu bar**.

#### CODE: APPEND

- File: `tests/reconciliation.test.ts`
- Target: End of second `it` block, closing both `it` and `describe`
- Lines: 68-72

```ts startLine=68
    const rerun = await reconcileAllInvoices(prisma);
    expect(rerun.updated).toEqual([]);
    expect(rerun.adjusted).toEqual([]);
  });
});
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Cursor

#### TALKING_POINTS

- Automates the sequential idempotency check right inside the Vitest suite.

### Card: Verify TypeScript compilation

> Duration: 40s

#### SAY

In the **integrated terminal at the bottom**, I'll run `npx tsc --noEmit` first to verify strict TypeScript compilation across the app, backfill script, and tests with zero type errors. I expect it to exit cleanly with no output.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npx tsc --noEmit
```

#### TALKING_POINTS: WHILE_WAITING

- Checks all modified files, the new `ReconciliationAdjustment` Prisma types, and the new test suite without touching `.next`.

#### EXPECT

- Exits with code `0` and no compiler errors.

#### TALKING_POINTS

- Confirm clean compilation aloud; if any type error appears, fix it live before running tests.

### Card: Run the full automated test suite

> Duration: 55s

#### SAY

Now, in the **integrated terminal at the bottom**, I'll run `npm test` against our reconciled database. I expect all three test files and seven tests to pass — covering baseline round orders, the integer-cent webhook contract, fractional cross-layer parity, issued immutability, and backfill idempotency.

#### ACTION: RUN_COMMAND

- Where: Integrated terminal at the bottom

```bash
npm test
```

#### TALKING_POINTS: WHILE_WAITING

- `tests/orderPricing.test.ts` checks the baseline round-number cases.
- `tests/webhookContract.test.ts` guards the external integer-cent webhook payload.
- `tests/reconciliation.test.ts` checks 0-cent parity on 5 fractional cases plus the live reconciled SQLite rows and backfill idempotency.

#### EXPECT

- 3 test files passed (`orderPricing.test.ts`, `webhookContract.test.ts`, `reconciliation.test.ts`), 7 tests passed.

#### TALKING_POINTS

- Read the actual pass/fail summary aloud; do not claim green until verified.

### Card: Restart the dev server to load the updated Prisma client

> Duration: 50s

#### SAY

Before checking the live UI in Chrome, one subtle detail: `src/lib/prisma.ts` caches `PrismaClient` on `globalThis` during development, so the dev server started earlier still holds the old client from before `ReconciliationAdjustment` existed. In the **integrated terminal at the bottom**, I'll click the first terminal tab running `npm run dev`, press `Control+C` to stop it, and restart `npm run dev`. I expect the server to come back up cleanly on port 3000 with the updated client.

#### ACTION: SWITCH_TERMINAL

- Target: First terminal tab (`npm run dev`)
- Where: Terminal tabs list on the right side of the integrated terminal at the bottom

#### ACTION: RUN_COMMAND

- Where: First terminal tab at the bottom (press `Ctrl+C` first — announce shortcut aloud — then run `npm run dev`)

```bash
npm run dev
```

#### TALKING_POINTS: WHILE_WAITING

- Restarting avoids stale `PrismaClient` schema errors when `OrderDetailPage` and `/api/orders/[id]` query `invoice.adjustments`.

#### EXPECT

- Next.js prints `Ready` on `http://localhost:3000`.

#### TALKING_POINTS

- Wait for `Ready` before minimizing Cursor and switching to Chrome.

### Card: Verify reconciled issued order A05 in Chrome

> Duration: 55s

#### SAY

Now I'll minimize **Cursor** and switch back to **Google Chrome**. In **Chrome's address bar at the top**, I'll open `http://localhost:3000/orders/A05`. I expect the Cart UI and Order API to agree at `$9.19`, the Stored Invoice to keep its original `$9.20` issued total untouched, and a green reconciliation banner showing the `-1c` adjustment and `$9.19` reconciled net total.

#### ACTION: SWITCH_APP

- Target: Minimize `Cursor`, then open `Google Chrome`
- Where: Cursor top-left minimize button, then `Google Chrome` icon in the Dock

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A05`

- Where: Chrome address bar at the top

#### EXPECT

| Field | Expected |
|---|---:|
| Cart UI Summary | $9.19 |
| Order API & Webhook | $9.19 (`totalCents: 919`, integer cents JSON) |
| Stored Invoice (original `ISSUED`) | $9.20 (`920 cents`) |
| Alert Title | `Reconciliation Adjustment: -$0.01 (-1c)` |
| Alert Description | `Reconciled Net Total: $9.19 (919c)` |

#### TALKING_POINTS

- Compare each actual rendered figure aloud; highlight original issued immutability alongside exact net-balance parity.

### Card: Verify updated pending order A06 and the order API JSON

> Duration: 55s

#### SAY

Next, in **Chrome's address bar at the top**, I'll check `http://localhost:3000/orders/A06` to confirm a mutable **PENDING** order was updated in place to `$32.90` with no adjustment banner. Then I'll open `http://localhost:3000/api/orders/A05` to verify the raw API JSON exposes `invoice.adjustments` while keeping `totals` and `webhook` strictly integer cents.

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A06`

- Where: Chrome address bar at the top

#### EXPECT

- `A06` (`PENDING`): Cart UI `$32.90`, Order API `$32.90` (`3290c`), Stored Invoice `$32.90` (`3290c`), and no adjustment alert banner.

#### ACTION: OPEN_BROWSER

`http://localhost:3000/api/orders/A05`

- Where: Chrome address bar at the top

#### EXPECT

- JSON response contains `totals.totalCents: 919`, `webhook.totalCents: 919` (integer cents), `invoice.totalCents: 920`, and `invoice.adjustments` with one entry (`amountCents: -1`, `reason: "Canonical rounding reconciliation"`, `idempotencyKey: "reconcile:..."`).

#### TALKING_POINTS

- Read the key actual JSON fields aloud to confirm API surfacing and webhook contract preservation.

### Card: Return to Cursor and confirm final workspace state

> Duration: 30s

#### SAY

Everything in the live UI and API checks out. I'll minimize **Google Chrome** and return to **Cursor**, switching back to the test terminal tab so our passing test results are visible before I wrap up.

#### ACTION: SWITCH_APP

- Target: Minimize `Google Chrome`, then open `Cursor`
- Where: Chrome top-left minimize button, then `Cursor` icon in the Dock

#### ACTION: SWITCH_TERMINAL

- Target: Second terminal tab (passing `npm test` output)
- Where: Terminal tabs list on the right side of the integrated terminal at the bottom

---

## Phase: Epilogue

### Card: Reflect on the approach and key decisions

> Duration: 50s

#### SAY

Stepping back, the core of this reconciliation wasn't adjusting formatting on one screen — it was establishing **one canonical integer-cent pricing policy** and applying it consistently across the storefront UI, order API, and invoice service without breaking the integer-cent webhook contract.

Four decisions shaped the design: **order-level rounding** to eliminate multi-line drift, **sharing the pure cent calculation** in the frontend instead of maintaining browser float math, using an **append-only adjustment ledger** so issued invoices remain strictly immutable, and driving backfill idempotency from the **net-balance delta plus a unique key** rather than a fragile boolean flag.

### Card: Contrast with novice traps and note current limitations

> Duration: 50s

#### SAY

A less experienced engineer often falls into one of four traps here: patching only the checkout UI while leaving the API and database out of sync, running a blanket update that overwrites already-issued customer invoices, writing a one-off backfill that stacks duplicate adjustments on retries, or switching webhook totals to decimals and breaking downstream consumers.

As for limitations: our current idempotency key (`reconcile:${invoice.id}`) scopes one reconciliation event per invoice and guarantees safe sequential retries, but concurrent backfill workers or future multi-event adjustments would need database transactions, row locking, and event-scoped keys. Rates also still use standard JavaScript numbers rather than an arbitrary-precision decimal library.

### Card: Share future directions and end the recording

> Duration: 45s

#### SAY

Looking ahead, this ledger structure opens clean next steps: supporting **sequential partial refunds** where order-level discounts and taxes must be prorated without over-refunding or mutating issued invoices, **hardening webhook delivery** with retries, idempotency headers, and cryptographic signing, and expanding into **multi-rate tax rules, multi-currency minor units, or finance audit reporting**.

Everything is saved and verified. Thanks for watching.

#### TALKING_POINTS

- Finish speaking completely and pause 1–2 seconds BEFORE bringing TaskRecorder to the front.
- Bring TaskRecorder forward, click **Stop Recording**, and wait until its status returns to **Idle**.

---

## Reference: Post-recording

### Card: Submission files and AutoQC checklist

#### EXPECT

- **`recording.zip`:** Upload the original TaskRecorder ZIP completely untouched (do not unzip or re-zip; verify it contains `ax.jsonl`, `frames.jsonl`, `input.jsonl`, `recording.log`, `metadata.json`, and screenshots).
- **`video.mp4`:** Upload untouched. Open locally in QuickTime to verify full playback, clean audio, and do a 1–2 minute blind listen test (eyes closed: can you tell what was done and where on screen?).
- **`Deliverables.zip`:** Non-empty ZIP with strictly lowercase numbered names starting at 1 (`input 1`, `artifact 1`, `final output 1` — e.g., folder `final output 1` containing the reconciled project / modified files, with at least one final output saved during the recording).
- **`Metadata.rtf`:** Save as real Rich Text (`.rtf`) from TextEdit, delete everything from `PLEASE DELETE THIS SECTION AND BELOW PRIOR TO SUBMISSION` downward, and upload in `Metadata.rtf Upload` (not just draft):
  - **Domain & Main App:** Match Studio exactly (`Main App`: `Cursor`).
  - **Topology (chronological, only `LOOKUP` / `CREATE` / `MODIFY`; exclude Finder, TaskRecorder, Accessibility Inspector, and TextEdit notes):**
    1. `Cursor` — `LOOKUP` (open repo, run baseline tests, start dev server)
    2. `Google Chrome` — `LOOKUP` (inspect Order Directory, A05, A04 discrepancies)
    3. `Cursor` — `MODIFY` (inspect root causes, create `canonicalPricing.ts`, refactor pricing layers, update Prisma schema, create & run `reconcileInvoices.ts`, update API/UI, add `reconciliation.test.ts`, run `tsc`, `npm test`, restart dev server)
    4. `Google Chrome` — `LOOKUP` (verify reconciled A05, updated A06, and `/api/orders/A05` JSON)
    5. `Cursor` — `LOOKUP` (confirm passing test output and deliver epilogue)
  - **Request:** Exact approved Goal string from Studio (identical to TextEdit note and TaskRecorder).
  - **Task Description:** High-level numbered list (`1.`, `2.`, `3.`, `4.`) matching the four phases.
- **AutoQC:** Click `Run full AutoQC` once and wait (10 min – 2 hr). Never use `Rerun failing` after fixes; always use `Run full AutoQC`. Dispute false positives with exact timestamps if needed.
