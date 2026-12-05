# LedgerCart Billing Reconciliation

## Reference: Preparation

### Card: Pre-flight environment and recording checklist

#### EXPECT

- **Repository baseline:** Checked out on `main` (`5bab963` / clean working tree), target solution verified against `sol` (`2a5a726`).
- **Database prerequisite (critical):** Run `npm run db:reset` on `main` **before** pressing Record so `prisma/dev.db` holds the original `Math.floor` invoice totals (`A01: 1980`, `A04: 1400`, `A05: 920`, `A08: 4051`). Never run `npm run db:seed` or `npm run db:reset` after editing `src/services/invoiceService.ts`, because `prisma/seed.ts` calls `buildInvoiceAmounts`.
- **Exact approved Goal text (confirm final Studio wording):** Paste this exact text identically into (1) a clean TextEdit note visible at recording start, (2) TaskRecorder `Task Description`, and (3) `Metadata.rtf` `Request` (never show `Metadata.rtf` on camera):
  - `Reconcile a billing application for Finance Operations where the checkout view, order API, and stored invoices disagree by 1–2 cents on discounted and taxed orders, by establishing a single source of truth for pricing and an audit-safe adjustment process. Deliver the unified billing logic, an idempotent backfill for existing records that leaves already-issued invoices untouched, updated billing views, and automated verification proving zero-cent discrepancy across all layers while keeping the external webhook contract intact.`
- **macOS & system settings:** Everything in English (macOS, Grok Build, Chrome, terminal, voice). Turn on Do Not Disturb; hide personal accounts, bookmarks, and PII. Enable `Display the time with seconds` in the menu bar clock. Place Dock on the left or right (never bottom). Reset pointer size to minimum and default black/white colors (`System Settings → Accessibility → Display → Pointer`). Keep laptop plugged in; use an external mouse and headset mic.
- **Required background apps:** Keep **Accessibility Inspector** running with its window closed via the red button (dot active in Dock; never Quit). Open **TaskRecorder** (3 green permissions, correct display, live green mic meter, `Used Apps` set strictly to **Grok Build** and **Google Chrome**). Keep **Insightful** running if in Trial/Production.
- **App setup before REC:** Open **Grok Build** with `ledgercart-billing` already loaded (AI autocomplete / tab completion **OFF**; deterministic TypeScript IntelliSense and Prettier **ON**) and start `npm run dev` in the first integrated terminal tab so the app is already live on `http://localhost:3000`. Open **Google Chrome** (clean/guest profile, no bookmarks bar). Size both to **Fill** (never macOS Full Screen) and **minimize** both before clicking Start Recording. Close Studio, Slack, guides, and unrelated windows. Keep only the TextEdit Goal note visible behind TaskRecorder.
- **Live pacing rules:** `ACTION` and `CODE` appear above `SAY` so you can glance at what to do first, then speak **What + Where** and your prediction before or during execution. Always **minimize** the current app before switching to another (no overlapping windows). Pause ~1 second after each click by speaking a short cue before typing or clicking again. Use `File → Save` in the `top-left menu bar` instead of `Cmd+S`. Keep consistent screen anchors: `top-left menu bar`, `Explorer sidebar on the left`, `main editor pane`, `integrated terminal at the bottom`, and `Chrome address bar at the top`. For small typos, never restart — use **Notice → Explain → Correct → Verify**.

### Card: Seeded orders pricing reference

#### EXPECT

- Glanceable reference for Diagnose, Reconcile, and Verify (do not read the table row by row on camera):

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

> Duration: 45s

#### ACTION: CLICK

- Target: Minimize button on `TaskRecorder` window
- Where: Top-left window control of TaskRecorder, leaving the TextEdit Goal document visible

#### SAY

Today I'm fixing a **billing bug** for Finance Operations. On orders with discounts and taxes, the checkout screen, the order API, and the saved invoice in the database can disagree by one or two cents.

I'm starting with a working billing app seeded with **draft**, **pending**, and **issued** orders, plus a passing baseline test suite. I'll use **Google Chrome** to inspect the live app before and after the fix, and **Grok Build** to edit the code, update the database, and run tests.

#### TALKING_POINTS

- Keep the TextEdit Goal note clearly visible for the first few seconds.
- Paraphrase naturally; do not read the Goal text word for word.

### Card: Outline the plan and switch to Google Chrome

> Duration: 35s

#### SAY

I'll work in four steps. First, I'll **diagnose** the live mismatch in Chrome and find why the three totals disagree in code. Second, I'll **unify pricing** into one shared cent-based rule while keeping the external webhook in whole cents. Third, I'll **fix the old database records** safely without editing already-issued invoices. Finally, I'll **show the adjustments** in the API and UI and verify zero-cent difference with tests and live checks.

Let's start in Chrome.

#### ACTION: SWITCH_APP

- Target: Minimize `TextEdit`, then open `Google Chrome`
- Where: TextEdit top-left minimize button, then `Google Chrome` icon in the Dock

---

## Phase: Diagnose

### Card: Inspect the Order Directory in Chrome

> Duration: 45s

#### ACTION: OPEN_BROWSER

`http://localhost:3000`

- Where: Chrome address bar at the top

#### SAY

The local app is already running against our seeded SQLite database. On this Order Directory table, I expect the simple round-number orders to match, while several discounted and taxed orders will be off by one or two cents between the API Total and the Invoice Total.

#### EXPECT

- `A01`–`A03` match (`$19.80`, `$86.40`, `$84.00`).
- `A04` (`$13.98` vs `$14.00`), `A05` (`$9.18` vs `$9.20`), `A07` (`$2.73` vs `$2.74`), and `A08` (`$40.52` vs `$40.51`) disagree by 1–2 cents.

#### TALKING_POINTS

- Contrast clean round orders with fractional ones without reading every row.
- Mention that `A06` (`$32.89` vs `$32.89`) looks fine on screen even though its math is also off by a cent.

### Card: Inspect clean order A01 as a baseline

> Duration: 40s

#### ACTION: CLICK

- Target: `Inspect` on row `A01`
- Where: Chrome, Order Directory table, right side of row `A01`

#### SAY

Let's open **A01** first as a clean baseline. It's an `ISSUED` order with a simple 10% discount and 10% tax, so there are no half-cents to round. I expect all three cards — Cart UI, Order API, and Stored Invoice — to agree at `$19.80`.

#### EXPECT

- Cart UI: `$19.80`, Order API & Webhook: `$19.80` (`totalCents: 1980`), Stored Invoice (`ISSUED`): `$19.80` (`1980 cents`).

#### TALKING_POINTS

- Confirm all three panels agree on a clean round-number order.
- Point to the Webhook JSON card: every money field (`subtotalCents`, `discountCents`, `taxCents`, `totalCents`) is a whole number of cents — we must not break that contract.

### Card: Inspect drifting order A05 and switch to Grok Build

> Duration: 50s

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A05`

- Where: Chrome address bar at the top

#### SAY

Now let's compare that with **A05**, which has three `$3.33` items, a 15% discount, and 8.25% tax. Because those percentages produce fractional cents, I expect all three panels to show different totals for the exact same order.

#### EXPECT

| Panel | Expected total |
|---|---:|
| Cart UI Summary | $9.19 |
| Order API & Webhook | $9.18 (`totalCents: 918`) |
| Stored Invoice (`ISSUED`) | $9.20 (`920 cents`) |

#### TALKING_POINTS

- Read the actual rendered numbers aloud and call out the 2-cent gap.
- Point out that `INV-A05` is already `ISSUED` — in finance, once an invoice is sent to a customer, we cannot overwrite its saved row.

#### ACTION: SWITCH_APP

- Target: Minimize `Google Chrome`, then open `Grok Build`
- Where: Chrome top-left minimize button, then `Grok Build` icon in the Dock

### Card: Quick tour of the repository and baseline tests

> Duration: 55s

#### ACTION: OPEN_TERMINAL

- Target: `+` (New Terminal) button
- Where: Top-right toolbar of the integrated terminal at the bottom (leaving the running `npm run dev` tab intact)

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npm test
```

#### SAY

The `ledgercart-billing` project is already open in Grok Build, with `npm run dev` running in the first terminal tab. Before we dig into the bug, let's look at how the codebase is laid out on the left: `src/app/` holds our Next.js pages and API routes like `/api/orders`, `src/components/` and `src/lib/formatters/` handle the checkout cart UI, `src/services/` computes API order totals and saves invoices, `src/webhooks/` builds the outbound webhook JSON, and `prisma/` holds our SQLite schema and seed script.

First I'll run `npm test` in a new terminal tab. I expect the baseline tests to pass because they only check round-number orders and the webhook format.

#### TALKING_POINTS: WHILE_WAITING

- Vitest runs `tests/orderPricing.test.ts` and `tests/webhookContract.test.ts`.

#### EXPECT

- 2 test files passed, 5 tests passed.

#### TALKING_POINTS

- Read the actual pass count aloud, then trace the three pricing files in the Explorer sidebar.

### Card: Root cause #1 — Float dollars in cartMath.ts

> Duration: 45s

#### ACTION: OPEN_FILE

`src/lib/formatters/cartMath.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/lib/formatters/cartMath.ts`
- Target: Main editor pane; `calculateCartDisplay`
- Lines: 26-34

```ts {2,6-9} startLine=26
  const subtotal = items.reduce((sum, item) => {
    const unitPriceDollars = item.unitPriceCents / 100;
    return sum + unitPriceDollars * item.quantity;
  }, 0);

  const discounted = subtotal * (1 - discountPercent / 100);
  const discount = subtotal - discounted;
  const total = discounted * (1 + taxRatePercent / 100);
  const tax = total - discounted;
```

#### SAY

Here is **root cause #1**: `calculateCartDisplay` — which `CartSummary.tsx` calls to render the Cart UI card on the order page — divides cents into floating-point dollars and never rounds between steps until `toFixed(2)` at the end. That's wrong because JavaScript floats lose precision on decimals and carry unrounded fractions of a cent from discount into tax, so the displayed total can drift by a cent.

### Card: Root cause #2 — Per-line rounding in orderPricing.ts

> Duration: 45s

#### ACTION: OPEN_FILE

`src/services/orderPricing.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/services/orderPricing.ts`
- Target: Main editor pane; `calculateOrderApiTotals`
- Lines: 27-38

```ts {3,5} startLine=27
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

#### SAY

Here is **root cause #2**: `calculateOrderApiTotals` — called by the `/api/orders` API routes and our order pages to compute API and webhook totals — rounds discount and tax separately on every single item. That's wrong because small rounding errors add up across items: on `A05`, each of the three `$3.33` items loses a fraction of a cent on tax, pulling the API total down to `$9.18`.

### Card: Root cause #3 — Floor truncation in invoiceService.ts

> Duration: 45s

#### ACTION: OPEN_FILE

`src/services/invoiceService.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/services/invoiceService.ts`
- Target: Main editor pane; `buildInvoiceAmounts`
- Lines: 24-31

```ts {5,7} startLine=24
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.floor(subtotalCents * (discountPercent / 100));
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.floor(netCents * (taxRatePercent / 100));
  const totalCents = netCents + taxCents;
```

#### SAY

Here is **root cause #3**: `buildInvoiceAmounts` works at the order level in cents, but uses `Math.floor` to cut off fractional cents instead of rounding to the nearest cent. Always rounding down makes discounts smaller — on `A05`, a `149.85`-cent discount becomes `149`, pushing the invoice up to `$9.20`. This runs through `createInvoiceForOrder` inside `POST /api/orders` right when a new order is saved, alongside the API total and webhook, so a brand-new order can immediately disagree with its own invoice.

### Card: Check the webhook contract in orderWebhook.ts

> Duration: 45s

#### ACTION: OPEN_FILE

`src/webhooks/orderWebhook.ts`

- Where: Explorer sidebar on the left

#### CODE: SHOW

- File: `src/webhooks/orderWebhook.ts`
- Target: Main editor pane; `assertIntegerCents` and `buildOrderWebhookPayload`
- Lines: 25-53

```ts {3-4,23-26} startLine=25
/** Guards the outbound webhook contract by rejecting fractional cent values. */
function assertIntegerCents(field: string, value: number): number {
  if (!Number.isInteger(value)) {
    throw new RangeError(`Webhook field ${field} must be an integer number of cents`);
  }
  return value;
}

/**
 * Builds the outbound `order.calculated` webhook payload (USD) from API totals,
 * enforcing integer-cent values for all monetary fields.
 */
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

#### SAY

Before we write code, look at `assertIntegerCents`: if any total is not a whole number of cents, the webhook throws an error. That tells us our single pricing rule must stay strictly in **whole cents**. Also remember `prisma/seed.ts` uses `buildInvoiceAmounts`, so once we fix it we must never re-seed the database — we want to reconcile the old rows in place.

---

## Phase: Unify pricing

### Card: Decision 1 — Round once at the order level

> Duration: 40s

#### SAY

Now for **Phase 2: unifying pricing**, and our **first design decision**: should we round **per item** or **once for the whole order**?

Rounding per item makes line-by-line splits easy, but as we saw on `A05`, rounding every item separately stacks small errors across multi-item carts.

Instead, I'll **round once at the order level** in whole cents: add all items first, round the order discount once with `Math.round`, subtract to get the net amount, and round tax once on that net amount. That gives us one clear source of truth for both new orders and historical reconciliation.

### Card: Create canonicalPricing.ts with shared types

> Duration: 45s

#### ACTION: CREATE_FOLDER

`src/lib/pricing`

- Where: Explorer sidebar on the left, inside `src/lib`

#### ACTION: CREATE_FILE

`src/lib/pricing/canonicalPricing.ts`

- Where: Explorer sidebar on the left, inside `src/lib/pricing`

#### CODE: INSERT

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Main editor pane; Top of new file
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

#### SAY

Creating one shared pricing module gives the UI, the API, and the invoice service the exact same cent-based input and output types.

### Card: Implement calculateCanonicalTotals and save

> Duration: 55s

#### CODE: APPEND

- File: `src/lib/pricing/canonicalPricing.ts`
- Target: Main editor pane; Below `CanonicalTotals`
- Lines: 13-23

```ts startLine=13
export function calculateCanonicalTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CanonicalTotals {
  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.round((netCents * taxRatePercent) / 100);
  return { subtotalCents, discountCents, taxCents, totalCents: netCents + taxCents };
}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

We sum `unitPriceCents * quantity` in whole cents, round the discount once, subtract it to get `netCents`, round tax once on that net amount, and return all four whole-cent totals — matching the webhook contract directly.

#### TALKING_POINTS

- Pure TypeScript with no database or server imports, so the frontend can use it too.

### Card: Decision 2 — Share canonical math with the frontend

> Duration: 35s

#### SAY

Before updating `cartMath.ts`, here is our **second design decision**: how should the checkout UI get its totals?

We could remove client-side math and always fetch totals from the server, but that would add a network round-trip whenever a cart changes interactively.

Because `calculateCanonicalTotals` is pure TypeScript with zero server dependencies, I'll **call it directly from `cartMath.ts`**. We keep instant UI updates and completely remove the browser float math.

### Card: Refactor cartMath.ts to use canonical pricing

> Duration: 55s

#### ACTION: OPEN_FILE

`src/lib/formatters/cartMath.ts`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/lib/formatters/cartMath.ts`
- Target: Main editor pane; Top of file, before `export interface CartLineItem`
- Lines: 1-2

```ts startLine=1
import { formatCents } from "@/lib/formatters/currency";
import { calculateCanonicalTotals, type CanonicalTotals } from "@/lib/pricing/canonicalPricing";
```

#### CODE: REPLACE

- File: `src/lib/formatters/cartMath.ts`
- Target: Main editor pane; Replace `export interface CartDisplaySummary {` through `total: number;`
- Lines: 9-9

```ts startLine=9
export interface CartDisplaySummary extends CanonicalTotals {
```

#### CODE: REPLACE

- File: `src/lib/formatters/cartMath.ts`
- Target: Main editor pane; Body of `calculateCartDisplay` (replacing `subtotal` through the `return` block)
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
- Where: Top-left menu bar in Grok Build

#### SAY

Extending `CanonicalTotals` swaps the old float fields for whole cents while keeping all four `*Formatted` strings that `CartSummary.tsx` renders. Delegating to `calculateCanonicalTotals` removes the float bug completely.

### Card: Refactor orderPricing.ts to use canonical pricing

> Duration: 40s

#### ACTION: OPEN_FILE

`src/services/orderPricing.ts`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/services/orderPricing.ts`
- Target: Main editor pane; Top of file, before `export interface PricingLineItem`
- Lines: 1-1

```ts startLine=1
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
```

#### CODE: REPLACE

- File: `src/services/orderPricing.ts`
- Target: Main editor pane; Body of `calculateOrderApiTotals` (replacing the `for` loop and `return` block)
- Lines: 24-24

```ts startLine=24
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

Because `OrderApiTotals` already has the exact same fields as `CanonicalTotals`, we only need one import and a one-line return. That removes the per-line rounding loop without changing any API or webhook types.

### Card: Refactor invoiceService.ts to use canonical pricing

> Duration: 40s

#### ACTION: OPEN_FILE

`src/services/invoiceService.ts`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/services/invoiceService.ts`
- Target: Main editor pane; Immediately after `import { prisma } from "@/lib/prisma";`
- Lines: 2-2

```ts startLine=2
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
```

#### CODE: REPLACE

- File: `src/services/invoiceService.ts`
- Target: Main editor pane; Body of `buildInvoiceAmounts` (replacing `subtotalCents` through the `return` block)
- Lines: 25-25

```ts startLine=25
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

Now all new invoices use the exact same order-level rounding instead of `Math.floor`. Existing rows already saved in SQLite are still untouched — we'll handle those safely in Phase 3.

### Card: Run baseline tests after unifying pricing

> Duration: 40s

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npm test
```

#### SAY

Before touching the database, I expect all five baseline tests to pass, proving our shared pricing function didn't break round-number orders or the integer-cent webhook contract.

#### TALKING_POINTS: WHILE_WAITING

- Runs `orderPricing.test.ts` and `webhookContract.test.ts` against the new shared function.

#### EXPECT

- 2 test files passed, 5 tests passed.

#### TALKING_POINTS

- Read the actual pass count aloud before moving to Phase 3.

---

## Phase: Reconcile historical data

### Card: Decision 3 — Never overwrite issued invoices

> Duration: 45s

#### SAY

Now we move to **Phase 3: fixing the old database records**, starting with our **third design decision**: what should we do with invoices that are already **ISSUED**?

The easy shortcut would be to update every invoice row in place. In real finance systems, editing an issued invoice breaks the audit trail and customer statements — even for one cent.

Instead, we split by status. **DRAFT** and **PENDING** invoices haven't been finalized yet, so we update them in place. Already **ISSUED** invoices stay completely untouched, and we insert a separate **append-only `ReconciliationAdjustment`** row so that the original invoice total plus its adjustment equals the true canonical total.

### Card: Add ReconciliationAdjustment to prisma/schema.prisma

> Duration: 55s

#### ACTION: OPEN_FILE

`prisma/schema.prisma`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `prisma/schema.prisma`
- Target: Main editor pane; Inside `model Invoice`, after `issuedAt DateTime?`
- Lines: 50-50

```prisma startLine=50
  adjustments   ReconciliationAdjustment[]
```

#### CODE: APPEND

- File: `prisma/schema.prisma`
- Target: Main editor pane; End of file, after `model Invoice`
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
- Where: Top-left menu bar in Grok Build

#### SAY

Each adjustment row stores a signed `amountCents` delta (like `-1` for a one-cent credit), a human-readable `reason`, a timestamp, and a unique `idempotencyKey` so the database itself blocks duplicate adjustments.

### Card: Push schema and regenerate Prisma Client

> Duration: 50s

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npm run db:push && npm run db:generate
```

#### SAY

I'll use `db:push` — never `db:reset` — so SQLite adds the new `ReconciliationAdjustment` table while keeping all eight historical invoices intact, and `db:generate` updates our TypeScript Prisma types.

#### TALKING_POINTS: WHILE_WAITING

- `db:push` alters the schema in place without wiping existing rows.
- `db:generate` adds `reconciliationAdjustment` and `invoice.adjustments` to `@prisma/client`.

#### EXPECT

- Prisma prints `Your database is now in sync with your Prisma schema.` and `Generated Prisma Client`.

#### TALKING_POINTS

- Confirm both commands succeeded cleanly before writing the backfill script.

### Card: Decision 4 — Make the backfill idempotent by net balance

> Duration: 40s

#### SAY

Before writing the backfill script, here is our **fourth design decision**: how do we make sure running the backfill twice never creates duplicate adjustments?

A simple `isReconciled` boolean flag on the invoice can easily get out of sync if rules change later.

Instead, we compute the **real remaining gap**: `canonicalTotal - (originalTotal + existingAdjustments)`. Once an adjustment is saved, the gap is zero so retries skip it automatically — and the `@unique` `idempotencyKey` (`reconcile:${inv.id}`) acts as a second safety net in SQLite.

### Card: Create prisma/reconcileInvoices.ts and load orders

> Duration: 45s

#### ACTION: CREATE_FILE

`prisma/reconcileInvoices.ts`

- Where: Explorer sidebar on the left, inside `prisma`

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Main editor pane; Top of new file
- Lines: 1-10

```ts startLine=1
import { prisma } from "../src/lib/prisma";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";

export async function reconcileAllInvoices(db = prisma) {
  const orders = await db.order.findMany({
    include: { items: true, invoice: { include: { adjustments: true } } },
    orderBy: { id: "asc" },
  });
  const updated: string[] = [];
  const adjusted: string[] = [];
```

#### SAY

Exporting `reconcileAllInvoices` with a default `prisma` client lets us run it both from the command line and directly inside our automated test. We load every order with its items, invoice, and any existing adjustments, and track which order IDs were updated or adjusted.

### Card: Handle mutable DRAFT and PENDING invoices

> Duration: 45s

#### CODE: INSERT

- File: `prisma/reconcileInvoices.ts`
- Target: Main editor pane; Inside `reconcileAllInvoices`, after `const adjusted`
- Lines: 12-23

```ts startLine=12
  for (const order of orders) {
    const inv = order.invoice;
    if (!inv) continue;
    const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent);

    if (inv.status !== "ISSUED") {
      if (inv.discountCents !== canonical.discountCents || inv.taxCents !== canonical.taxCents) {
        await db.invoice.update({ where: { id: inv.id }, data: canonical });
        updated.push(order.id);
      }
      continue;
    }
```

#### SAY

For any `DRAFT` or `PENDING` invoice whose discount or tax differs from canonical pricing, we update its stored amounts in place and record the order ID in `updated`. Clean orders like `A02` and `A03` are skipped.

### Card: Append adjustments for ISSUED invoices and add CLI entry

> Duration: 55s

#### CODE: APPEND

- File: `prisma/reconcileInvoices.ts`
- Target: Main editor pane; End of `reconcileAllInvoices` and CLI entrypoint
- Lines: 25-39

```ts startLine=25
    const adjSum = inv.adjustments.reduce((s, a) => s + a.amountCents, 0);
    const delta = canonical.totalCents - (inv.totalCents + adjSum);
    if (delta === 0) continue;

    await db.reconciliationAdjustment.create({
      data: { invoiceId: inv.id, amountCents: delta, reason: "Canonical rounding reconciliation", idempotencyKey: `reconcile:${inv.id}` },
    });
    adjusted.push(order.id);
  }
  return { updated, adjusted };
}

if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  reconcileAllInvoices().then((r) => console.log("Reconciliation:", r)).finally(() => prisma.$disconnect());
}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

For `ISSUED` invoices, we never call `db.invoice.update`. We sum any existing adjustments, compute the remaining `delta`, and only insert a `ReconciliationAdjustment` row when `delta` is non-zero. The bottom guard runs the backfill only when invoked as a CLI script, not when imported by Vitest.

### Card: Register db:reconcile in package.json

> Duration: 35s

#### ACTION: OPEN_FILE

`package.json`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `package.json`
- Target: Main editor pane; Inside `"scripts"`, immediately after `"db:seed"`
- Lines: 17-17

```json startLine=17
    "db:reconcile": "tsx prisma/reconcileInvoices.ts",
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

Adding `db:reconcile` gives Finance Ops one clean npm script to run the backfill.

### Card: Run the backfill and verify idempotency live

> Duration: 55s

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npm run db:reconcile
```

#### SAY

On this first run, I expect mutable orders `A06` and `A07` to be updated in place, issued orders `A04`, `A05`, and `A08` to get `-1` cent adjustments, and clean orders `A01`–`A03` to be skipped.

#### EXPECT

```text
Reconciliation: { updated: [ 'A06', 'A07' ], adjusted: [ 'A04', 'A05', 'A08' ] }
```

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npm run db:reconcile
```

#### SAY

Now I'll run `npm run db:reconcile` a second time. Because the net gap is now zero for every order, I expect both arrays to come back empty — proving the backfill is safe to re-run.

#### EXPECT

```text
Reconciliation: { updated: [], adjusted: [] }
```

#### TALKING_POINTS

- Read both actual terminal outputs aloud before moving to Phase 4.

---

## Phase: Surface & verify

### Card: Include adjustments in GET /api/orders/[id]

> Duration: 40s

#### ACTION: OPEN_FILE

`src/app/api/orders/[id]/route.ts`

- Where: Explorer sidebar on the left

#### CODE: REPLACE

- File: `src/app/api/orders/[id]/route.ts`
- Target: Main editor pane; Inside `prisma.order.findUnique` `include`, replacing `invoice: true,`
- Lines: 22-22

```ts startLine=22
        invoice: { include: { adjustments: true } },
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

Now for **Phase 4: surfacing adjustments and verifying everything**. Including `adjustments` here returns each invoice's audit trail in the order detail JSON while leaving the existing `totals` and integer-cent `webhook` contract unchanged.

### Card: Load adjustments and compute adjTotal in OrderDetailPage

> Duration: 50s

#### ACTION: OPEN_FILE

`src/app/orders/[id]/page.tsx`

- Where: Explorer sidebar on the left

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Main editor pane; Imports section, immediately after `StatusBadge`
- Lines: 18-18

```tsx startLine=18
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
```

#### CODE: REPLACE

- File: `src/app/orders/[id]/page.tsx`
- Target: Main editor pane; Inside `prisma.order.findUnique` `include`, replacing `invoice: true,`
- Lines: 56-56

```tsx startLine=56
      invoice: { include: { adjustments: true } },
```

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Main editor pane; Immediately after `rawItemsSubtotalCents`
- Lines: 81-81

```tsx startLine=81
  const adjTotal = order.invoice?.adjustments.reduce((s, a) => s + a.amountCents, 0) ?? 0;
```

#### SAY

We import our `Alert` UI component, load `invoice.adjustments` in the page query, and sum their cent deltas once in `adjTotal` so the JSX stays clean.

### Card: Render the reconciliation alert banner and save

> Duration: 50s

#### CODE: INSERT

- File: `src/app/orders/[id]/page.tsx`
- Target: Main editor pane; Inside the Stored Invoice card, right after the `Invoice Total` row and before `Invoice Metadata`
- Lines: 312-322

```tsx startLine=312
                {order.invoice.adjustments.length > 0 && (
                  <Alert variant="success">
                    <AlertTitle>
                      Reconciliation Adjustment: {adjTotal > 0 ? "+" : ""}
                      {formatCents(adjTotal)} ({adjTotal}c)
                    </AlertTitle>
                    <AlertDescription>
                      Reconciled Net Total: {formatCents(order.invoice.totalCents + adjTotal)} ({order.invoice.totalCents + adjTotal}c)
                    </AlertDescription>
                  </Alert>
                )}
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

When an issued invoice has adjustments, Finance Ops sees both the untouched original total and a green banner with the adjustment and reconciled net total. Orders without adjustments render no banner.

### Card: Create reconciliation.test.ts with imports and baseline maps

> Duration: 50s

#### ACTION: CREATE_FILE

`tests/reconciliation.test.ts`

- Where: Explorer sidebar on the left, inside `tests`

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Main editor pane; Top of new file
- Lines: 1-18

```ts startLine=1
import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { prisma } from "@/lib/prisma";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

afterAll(() => prisma.$disconnect());

describe("Billing reconciliation", () => {
  it("proves 0-cent parity across all layers, ISSUED immutability, and idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });
    const issuedOriginals: Record<string, number> = { A01: 1980, A04: 1400, A05: 920, A08: 4051 };
    const expectedDrifted: Record<string, number> = { A04: 1399, A05: 919, A06: 3290, A07: 273, A08: 4050 };
```

#### SAY

Next, let's write one automated test that checks all eight real orders in SQLite. We pin `issuedOriginals` so any accidental edit to an issued invoice fails immediately, and `expectedDrifted` to lock in the exact canonical totals for `A04` through `A08`.

### Card: Assert zero-cent parity across all five layers

> Duration: 50s

#### CODE: INSERT

- File: `tests/reconciliation.test.ts`
- Target: Main editor pane; Inside the `it` block, after `expectedDrifted`
- Lines: 20-30

```ts startLine=20
    for (const o of orders) {
      const canonical = calculateCanonicalTotals(o.items, o.discountPercent, o.taxRatePercent).totalCents;
      const api = calculateOrderApiTotals(o.items, o.discountPercent, o.taxRatePercent);
      const inv = o.invoice!;
      const adjSum = inv.adjustments.reduce((s, a) => s + a.amountCents, 0);

      if (expectedDrifted[o.id]) expect(canonical).toBe(expectedDrifted[o.id]);
      expect(calculateCartDisplay(o.items, o.discountPercent, o.taxRatePercent).totalCents).toBe(canonical);
      expect(api.totalCents).toBe(canonical);
      expect(buildInvoiceAmounts(o.items, o.discountPercent, o.taxRatePercent).totalCents).toBe(canonical);
      expect(buildOrderWebhookPayload(o, api).totalCents).toBe(canonical);
```

#### SAY

For every order, we verify that the Cart UI, Order API, invoice builder, and integer-cent webhook all match the exact canonical total down to zero cents.

### Card: Assert immutability, backfill idempotency, and save

> Duration: 45s

#### CODE: APPEND

- File: `tests/reconciliation.test.ts`
- Target: Main editor pane; Inside the `for` loop, closing the loop, `it`, and `describe`
- Lines: 32-43

```ts startLine=32
      if (inv.status === "ISSUED") {
        expect(inv.totalCents).toBe(issuedOriginals[o.id]);
        expect(inv.totalCents + adjSum).toBe(canonical);
      } else {
        expect(inv.totalCents).toBe(canonical);
        expect(inv.adjustments).toHaveLength(0);
      }
    }

    expect(await reconcileAllInvoices()).toEqual({ updated: [], adjusted: [] });
  });
});
```

#### ACTION: SAVE_FILE

- Target: `File → Save`
- Where: Top-left menu bar in Grok Build

#### SAY

Finally, we check that every `ISSUED` invoice kept its original total while `totalCents + adjSum` equals canonical, every draft or pending invoice matches directly with zero adjustments, and re-running `reconcileAllInvoices` does nothing.

### Card: Run TypeScript check and full test suite

> Duration: 50s

#### ACTION: RUN_COMMAND

- Where: Second integrated terminal tab at the bottom

```bash
npx tsc --noEmit && npm test
```

#### SAY

I expect TypeScript to compile with zero errors and all three test files — six tests in total — to pass across pricing, webhook contract, and reconciliation.

#### TALKING_POINTS: WHILE_WAITING

- Checks all types including the new `ReconciliationAdjustment` model, then runs Vitest across `orderPricing.test.ts`, `webhookContract.test.ts`, and `reconciliation.test.ts`.

#### EXPECT

- `tsc` exits with code `0`.
- 3 test files passed, 6 tests passed.

#### TALKING_POINTS

- Read the actual compiler and Vitest summary aloud before restarting the dev server.

### Card: Restart the dev server to reload Prisma Client

> Duration: 45s

#### ACTION: SWITCH_TERMINAL

- Target: First terminal tab (`npm run dev`)
- Where: Terminal tabs list on the right side of the integrated terminal at the bottom

#### ACTION: RUN_COMMAND

- Where: First terminal tab at the bottom (press `Ctrl+C` first — announce shortcut aloud — then run `npm run dev`)

```bash
npm run dev
```

#### SAY

Because Next.js caches `PrismaClient` in memory during development, the running server still holds the old schema without `adjustments`. Restarting reloads the updated client, and I expect the app to come back up on port 3000.

#### EXPECT

- Next.js prints `Ready` on `http://localhost:3000`.

#### TALKING_POINTS

- Wait for `Ready` before minimizing Grok Build and switching to Chrome.

### Card: Verify reconciled order A05 in Chrome

> Duration: 50s

#### ACTION: SWITCH_APP

- Target: Minimize `Grok Build`, then open `Google Chrome`
- Where: Grok Build top-left minimize button, then `Google Chrome` icon in the Dock

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A05`

- Where: Chrome address bar at the top

#### SAY

Back on issued order **A05**, I expect the Cart UI and Order API to agree at `$9.19`, the Stored Invoice to keep its original `$9.20` untouched, and a green banner showing the `-1c` adjustment and `$9.19` reconciled net total.

#### EXPECT

| Field | Expected |
|---|---:|
| Cart UI Summary | $9.19 |
| Order API & Webhook | $9.19 (`totalCents: 919`, whole cents JSON) |
| Stored Invoice (original `ISSUED`) | $9.20 (`920 cents`) |
| Alert Title | `Reconciliation Adjustment: -$0.01 (-1c)` |
| Alert Description | `Reconciled Net Total: $9.19 (919c)` |

#### TALKING_POINTS

- Compare each actual number aloud; highlight that `INV-A05` was never overwritten.

### Card: Verify pending order A06 and the order API JSON

> Duration: 50s

#### ACTION: OPEN_BROWSER

`http://localhost:3000/orders/A06`

- Where: Chrome address bar at the top

#### SAY

For mutable **PENDING** order **A06**, I expect all three cards to agree directly at `$32.90` with no adjustment banner.

#### EXPECT

- `A06` (`PENDING`): Cart UI `$32.90`, Order API `$32.90`, Stored Invoice `$32.90`, no alert banner.

#### ACTION: OPEN_BROWSER

`http://localhost:3000/api/orders/A05`

- Where: Chrome address bar at the top

#### SAY

And in the raw `/api/orders/A05` JSON, I expect `invoice.adjustments` to show the `-1c` audit entry while `totals` and `webhook` stay whole cents (`919`).

#### EXPECT

- `totals.totalCents: 919`, `webhook.totalCents: 919`, `invoice.totalCents: 920`, and one adjustment (`amountCents: -1`, `reason: "Canonical rounding reconciliation"`).

#### TALKING_POINTS

- Read the key JSON fields aloud to confirm both API surfacing and webhook contract preservation.

### Card: Return to Grok Build and confirm final state

> Duration: 25s

#### ACTION: SWITCH_APP

- Target: Minimize `Google Chrome`, then open `Grok Build`
- Where: Chrome top-left minimize button, then `Grok Build` icon in the Dock

#### ACTION: SWITCH_TERMINAL

- Target: Second terminal tab (passing `npm test` output)
- Where: Terminal tabs list on the right side of the integrated terminal at the bottom

#### SAY

With the live UI and API verified, let's keep our passing test output on screen as we wrap up.

---

## Phase: Epilogue

### Card: Recap the fix and key decisions

> Duration: 45s

#### SAY

Stepping back, the real fix wasn't tweaking display formatting on one page — it was creating **one shared whole-cent pricing rule** and using it everywhere across the Cart UI, Order API, and invoice service without breaking the integer-cent webhook.

Four decisions guided the work: **rounding once at the order level** so multi-item carts don't drift, **sharing that pure function with the frontend** to eliminate browser floats, using an **append-only adjustment table** so issued invoices stay untouched, and basing **backfill idempotency on the remaining net balance plus a unique key** instead of a boolean flag.

### Card: Common mistakes, limits, and next steps

> Duration: 55s

#### SAY

Common mistakes on a task like this are patching only the checkout UI, overwriting already-issued invoices with a blanket update, running a backfill that stacks duplicate adjustments on retry, or switching webhook fields to decimals.

As for limits: our `reconcile:${inv.id}` key makes sequential retries safe, but parallel workers or multiple future adjustments would need database transactions and event-specific keys, and percentage rates still use standard JavaScript numbers rather than an arbitrary-precision decimal library.

Natural next steps would be supporting **partial refunds** without mutating issued invoices, adding **webhook retries and signing**, and expanding to **multi-currency minor units**.

Everything is saved and verified. Thanks for watching.

#### TALKING_POINTS

- Finish speaking completely and pause 1–2 seconds BEFORE bringing TaskRecorder to the front.
- Click **Stop Recording** in TaskRecorder and wait until status returns to **Idle**.

---

## Reference: Post-recording

### Card: Submission files and AutoQC checklist

#### EXPECT

- **`recording.zip`:** Upload the original TaskRecorder ZIP completely untouched (do not unzip or re-zip; verify it contains `ax.jsonl`, `frames.jsonl`, `input.jsonl`, `recording.log`, `metadata.json`, and screenshots).
- **`video.mp4`:** Upload untouched. Open locally in QuickTime to verify full playback, clean audio, and do a 1–2 minute blind listen test (eyes closed: can you tell what was done and where on screen?).
- **`Deliverables.zip`:** Non-empty ZIP with strictly lowercase numbered names starting at 1 (`input 1`, `artifact 1`, `final output 1` — e.g., folder `final output 1` containing the reconciled project / modified files, with at least one final output saved during the recording).
- **`Metadata.rtf`:** Save as real Rich Text (`.rtf`) from TextEdit, delete everything from `PLEASE DELETE THIS SECTION AND BELOW PRIOR TO SUBMISSION` downward, and upload in `Metadata.rtf Upload` (not just draft):
  - **Domain & Main App:** Match Studio exactly (`Main App`: `Grok Build`).
  - **Topology (chronological, only `LOOKUP` / `CREATE` / `MODIFY`; exclude Finder, TaskRecorder, Accessibility Inspector, and TextEdit notes):**
    1. `Google Chrome` — `LOOKUP` (inspect Order Directory, clean order A01, and drifting order A05)
    2. `Grok Build` — `MODIFY` (tour repo, run baseline tests, inspect root causes, create `canonicalPricing.ts`, refactor pricing layers, update Prisma schema, create & run `reconcileInvoices.ts`, update API/UI, add `reconciliation.test.ts`, run `tsc` and `npm test`, restart dev server)
    3. `Google Chrome` — `LOOKUP` (verify reconciled A05, updated A06, and `/api/orders/A05` JSON)
    4. `Grok Build` — `LOOKUP` (confirm passing test output and deliver epilogue)
  - **Request:** Exact approved Goal string from Studio (identical to TextEdit note and TaskRecorder).
  - **Task Description:** High-level numbered list (`1.`, `2.`, `3.`, `4.`) matching the four phases.
- **AutoQC:** Click `Run full AutoQC` once and wait (10 min – 2 hr). Never use `Rerun failing` after fixes; always use `Run full AutoQC`. Dispute false positives with exact timestamps if needed.
