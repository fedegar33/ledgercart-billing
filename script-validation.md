# Recording Script Validation — LedgerCart Billing Reconciliation

## Summary

- **Script file:** `script.md`
- **Verified refs:** Base `main` (`13546e2`) → Solution `sol` (`7e33abf`)
- **Validation status:** Pass (with pre-recording items and provisional typing caveats documented below)
- **Structural format checks:** 0 errors (`script-format.md` v1 contract verified programmatically)
- **Code reconstruction checks:** 10/10 diff files covered, 0 missing files, 0 extra files, 100% verbatim match on all `CODE: SHOW` (`main`) and `CODE: INSERT` / `APPEND` / `REPLACE` (`sol`) blocks at exact intermediate line numbers
- **Runtime execution status:** **Not executed** (read-only analysis per constraints). All `EXPECT` blocks in `script.md` are mathematically derived predictions from `main` and `sol` source code, not observed runtime outputs.

---

## Phase Duration Breakdown & Platform Caps

| Section | Type | Cards | Planned Duration | Cap / Target | Status |
|---|---|---:|---:|---|---|
| `Reference: Preparation` | Untimed | 2 | — | Excluded from timer | Pass |
| `Phase: Introduction` | Timed | 2 | 90s (`1m30s`) | ≤ 2:00 (`120s`) | Pass (30s margin) |
| `Phase: Diagnose` | Timed | 10 | 460s (`7m40s`) | Approved phase #1 | Pass |
| `Phase: Unify pricing` | Timed | 12 | 570s (`9m30s`) | Approved phase #2 | Pass |
| `Phase: Reconcile historical data` | Timed | 15 | 725s (`12m05s`) | Approved phase #3 | Pass |
| `Phase: Surface & verify` | Timed | 16 | 785s (`13m05s`) | Approved phase #4 | Pass |
| `Phase: Epilogue` | Timed | 3 | 145s (`2m25s`) | ≤ 4:00 (`240s`) | Pass (95s margin) |
| `Reference: Post-recording` | Untimed | 1 | — | Excluded from timer | Pass |
| **Total Timed Recording** | **Timed** | **58** | **2,775s (`46m15s`)** | **40–50 min** (hard cap 55:59) | **Pass (3m45s margin below 50:00)** |

### App Time Split (Timed Recording)

| App | Planned Time | Share | Notes |
|---|---:|---:|---|
| **Cursor** (Main App) | 2,440s (`40m40s`) | 87.9% | Dominates recording as required for Main App |
| **Google Chrome** | 245s (`4m05s`) | 8.8% | Live Diagnose (`/` + `A05` + `A04`) and Verify (`A05` + `A06` + `/api/orders/A05`) |
| **TextEdit** (Intro note only) | 90s (`1m30s`) | 3.2% | Visible during Introduction only; excluded from `Metadata.rtf` Topology |

---

## Typing Budget Estimate (**Provisional**)

No measured typing pace was provided, so all typing-time figures below are **provisional** and should be checked against a rehearsal in the actual recording environment.

### Measured Character Burden

| Category | Count |
|---|---:|
| Typed code characters (trimmed non-whitespace lines across all 10 files) | 7,202 chars |
| Terminal commands (10 invocations: `npm test` ×3, `npm run dev` ×2, `npm run db:push`, `npm run db:generate`, `npm run db:reconcile` ×2, `npx tsc --noEmit`) | 136 chars |
| Browser URLs (5 navigations) | ~140 chars |
| **Total raw trimmed characters** | **~7,478 chars** |

### Breakdown by File (Trimmed Characters)

| File | Added/Replaced Non-Empty Lines | Trimmed Chars |
|---|---:|---:|
| `tests/reconciliation.test.ts` | 62 | 3,110 |
| `prisma/reconcileInvoices.ts` | 52 | 1,500 |
| `src/lib/pricing/canonicalPricing.ts` | 29 | 681 |
| `src/app/orders/[id]/page.tsx` | 24 | 565 |
| `src/lib/formatters/cartMath.ts` | 12 | 496 |
| `prisma/schema.prisma` | 10 | 338 |
| `src/services/orderPricing.ts` | 8 | 264 |
| `src/services/invoiceService.ts` | 2 | 146 |
| `package.json` | 1 | 50 |
| `src/app/api/orders/[id]/route.ts` | 5 | 42 |

### Effective Typing Percentage vs. 35% Cap (against `46m15s` = `2,775s`)

Platform rules permit Cursor's **deterministic IntelliSense** (symbol/import completion, auto-closing brackets/quotes/JSX tags), **Prettier**, and **in-file `Cmd+C`/`Cmd+V`** (never external copy/paste). `tests/reconciliation.test.ts` alone accounts for 43% of raw characters (`3,110` chars), including 15 repeated `{ unitPriceCents: ..., quantity: ... }` item objects and 5 parallel `expect(...)` lines. Using deterministic IntelliSense (~30% keystroke reduction on TypeScript/Prisma/JSX) plus in-file `Cmd+C`/`Cmd+V` for repeated test-case item literals reduces manual typing to roughly **4,400–4,850 effective keystrokes**.

| Scenario | Assumed Effective Pace | Active Typing Time | % of 46m15s | Vs. 35% Cap |
|---|---|---:|---:|---|
| Effective (~4,600 keystrokes, IntelliSense + in-file `Cmd+C`/`Cmd+V`) | 350 CPM (~70 WPM) | 13.1 min (`789s`) | **28.4%** | Pass (6.6% margin) |
| Effective (~4,600 keystrokes, IntelliSense + in-file `Cmd+C`/`Cmd+V`) | 300 CPM (~60 WPM) | 15.3 min (`920s`) | **33.2%** | Pass (1.8% margin) |
| Effective (~4,600 keystrokes, IntelliSense + in-file `Cmd+C`/`Cmd+V`) | 250 CPM (~50 WPM) | 18.4 min (`1,104s`) | **39.8%** | **Risk: exceeds 35%** |
| Raw (~7,478 chars, zero IntelliSense, zero in-file duplication) | 300 CPM (~60 WPM) | 24.9 min (`1,496s`) | **53.9%** | **Risk: exceeds 35%** |

**Actionable note:** Keep deterministic IntelliSense enabled (with AI autocomplete / Cursor Tab **OFF**) and use in-file `Cmd+C`/`Cmd+V` when typing the repeated `{ unitPriceCents, quantity }` entries in `tests/reconciliation.test.ts`. If your measured pace is closer to 50 WPM, rehearse `reconciliation.test.ts` specifically to keep active typing under 35% without rushing or adding filler.

---

## Goal-to-Card Coverage Mapping

### Core Goal Deliverables

| Goal Requirement | Covered In Cards |
|---|---|
| Trace 1–2 cent discrepancy across Cart UI, Order API, and Stored Invoices | `Inspect the Order Directory in Chrome`, `Inspect order A05 across all three billing surfaces`, `Spot-check order A04 and return to Cursor`, `Inspect browser float math in cartMath.ts`, `Inspect per-line rounding in orderPricing.ts`, `Inspect truncation in invoiceService.ts` |
| Single source of truth for integer-cent pricing (`canonicalPricing.ts`) | `Decision 1 — Choose order-level rounding`, `Create canonicalPricing.ts and define its interfaces`, `Add the function signature and integer subtotal`, `Compute order-level discount and tax`, `Return canonical totals and save canonicalPricing.ts` |
| Connect Cart UI, Order API, and Invoice creation to unified rule | `Decision 2 — Share canonical math with the frontend`, `Update imports and summary types in cartMath.ts`, `Delegate calculateCartDisplay to canonical totals and save`, `Update imports and types in orderPricing.ts`, `Delegate calculateOrderApiTotals and save`, `Refactor invoiceService.ts to use canonical totals` |
| Keep external integer-cent webhook contract intact | `Inspect the webhook contract and seed dependency`, `Verify baseline tests after unifying pricing`, `Assert zero-cent cross-layer parity for every case`, `Run the full automated test suite`, `Verify updated pending order A06 and the order API JSON` |
| Audit-safe adjustment ledger preserving already-issued invoices | `Decision 3 — Preserve issued invoices with an adjustment ledger`, `Add the adjustments relation to Invoice in schema.prisma`, `Add the ReconciliationAdjustment model and save`, `Push the schema non-destructively`, `Regenerate the Prisma client` |
| Idempotent historical backfill (mutable updated, issued untouched, zero duplicates on retry) | `Decision 4 — Guarantee backfill idempotency`, `Create reconcileInvoices.ts and query orders` through `Register the db:reconcile script in package.json`, `Run the backfill for the first time`, `Re-run the backfill to verify idempotency` |
| Updated API and Finance Ops UI displaying adjustments and reconciled net total | `Include adjustments in the order detail API`, `Import Alert and load adjustments in the order detail page`, `Compute adjustment total and net balance in page.tsx`, `Render the reconciliation Alert and save page.tsx`, `Verify reconciled issued order A05 in Chrome`, `Verify updated pending order A06 and the order API JSON` |
| Automated verification proving zero-cent parity, immutability, and idempotency | `Create reconciliation.test.ts with imports and teardown` through `Run the full automated test suite` |

### Anticipated Judgment Calls (4 of 4 Covered)

1. **Order-level vs. per-line rounding:** `Phase: Unify pricing` → `Card: Decision 1 — Choose order-level rounding`
2. **Frontend sharing pure canonical math vs. server-only totals:** `Phase: Unify pricing` → `Card: Decision 2 — Share canonical math with the frontend`
3. **Append-only adjustment ledger vs. mutating issued invoices:** `Phase: Reconcile historical data` → `Card: Decision 3 — Preserve issued invoices with an adjustment ledger`
4. **Net-balance delta + unique key vs. boolean reconciled flag:** `Phase: Reconcile historical data` → `Card: Decision 4 — Guarantee backfill idempotency`

### Novice Traps & Chain Vision (Epilogue Only)

- **All 4 novice traps** (quick UI patch, overwriting issued history, non-idempotent backfill compounding drift, switching API/webhook totals to decimals): covered in `Phase: Epilogue` → `Card: Contrast with novice traps and note current limitations`.
- **All 3 Chain Vision directions** (sequential partial refunds, webhook delivery hardening, multi-rate tax / multi-currency / audit reporting): kept strictly as reflection in `Phase: Epilogue` → `Card: Share future directions and end the recording` (not implemented).

---

## Code Reconstruction & Anchor Audit

All 10 files changed between `main` (`13546e2`) and `sol` (`7e33abf`) were verified programmatically:

| File | Change Type | Script Coverage | Line-Anchor Accuracy |
|---|---|---|---|
| `src/lib/pricing/canonicalPricing.ts` | New (32 lines) | 4 cards (`1-11`, `13-21`, `22-24`, `26-32`) | 100% verbatim match to `sol` |
| `src/lib/formatters/cartMath.ts` | Modified | 1 `SHOW` (`main` `22-30`) + 2 edit cards (`1-2`, `10-13`, `25-33`) | 100% verbatim match to `main` & `sol` |
| `src/services/orderPricing.ts` | Modified | 1 `SHOW` (`main` `23-34`) + 2 edit cards (`1-8`, `15-15`) | 100% verbatim match to `main` & `sol` |
| `src/services/invoiceService.ts` | Modified | 1 `SHOW` (`main` `20-27`) + 1 edit card (`2-2`, `21-21`) | 100% verbatim match to `main` & `sol` |
| `prisma/schema.prisma` | Modified | 2 edit cards (`50-50`, `53-61`) | 100% semantic & field match to `sol` (Prettier/Prisma aligns spacing on save) |
| `prisma/reconcileInvoices.ts` | New (62 lines) | 6 cards (`1-8`, `10-21`, `23-34`, `36-41`, `43-55`, `57-62`) | 100% verbatim match to `sol` |
| `package.json` | Modified | 1 edit card (`17-17`) | 100% verbatim match to `sol` |
| `src/app/api/orders/[id]/route.ts` | Modified | 1 edit card (`22-26`) | 100% verbatim match to `sol` |
| `src/app/orders/[id]/page.tsx` | Modified | 3 edit cards (`18-18`, `56-60`, `315-321`, `322-332`) | 100% verbatim match to `sol` |
| `tests/reconciliation.test.ts` | New (72 lines) | 6 cards (`1-14`, `16-24`, `26-39`, `41-52`, `54-66`, `68-72`) | 100% verbatim match to `sol` |
| `src/webhooks/orderWebhook.ts` | Unchanged (inspected) | 1 `SHOW` (`main` `25-48`) | 100% verbatim match to `main` |

---

## Platform Rules, Stateful Safeguards & Technical Accuracy Audit

- **What + Where narration:** 100% of modifying cards (`CREATE_FOLDER`, `CREATE_FILE`, `CODE: INSERT/APPEND/REPLACE`, `SAVE_FILE`) include an explicit preceding `SAY` block naming both the action and a consistent fixed screen anchor (`top-left menu bar`, `Explorer sidebar on the left`, `main editor pane`, `integrated terminal at the bottom`, `Chrome address bar at the top`).
- **Keyboard shortcuts:** Only **1** non-copy/paste shortcut is planned across the entire recording (`Ctrl+C`, explicitly announced aloud to restart `npm run dev`), well below the 10-shortcut AutoQC cap. Every file save uses `File → Save` in the top-left menu bar.
- **Window management:** Every app transition (`TextEdit → Cursor`, `Cursor → Chrome`, `Chrome → Cursor`) explicitly minimizes the outgoing app first; no Full Screen or window overlap.
- **Predict → Act → Verify & honesty:** Every terminal command and browser check predicts an expected outcome, supplies substantive `TALKING_POINTS: WHILE_WAITING`, labels `EXPECT` as expected (never confirmed), and instructs the speaker to compare and narrate actual observed output.
- **Database seeding & test dependency safeguard:** `tests/reconciliation.test.ts` asserts `immutableOriginals` (`A01: 1980`, `A04: 1400`, `A05: 920`, `A08: 4051`) against the live SQLite database. `prisma/seed.ts` imports `buildInvoiceAmounts`, so the database **must** be seeded on `main` before recording and **never** reseeded after editing `src/services/invoiceService.ts`. `npm test` for the new suite is scheduled strictly after `npm run db:push`, `npm run db:generate`, and `npm run db:reconcile`.
- **Dev server Prisma singleton cache safeguard:** Because `src/lib/prisma.ts` caches `PrismaClient` on `globalThis` in development, the script explicitly restarts `npm run dev` in Phase 4 after schema push and client generation so Next.js reloads the updated `ReconciliationAdjustment` model before opening Chrome.
- **Technical overstatement audit:**
  - Sequential retry idempotency (`delta === 0` skip) is separated from concurrent execution guarantees (`@unique` on `idempotencyKey` prevents duplicate rows at the DB layer, but concurrent runners would error on unique constraint violation rather than silently succeeding).
  - Rate math in `canonicalPricing.ts` explicitly notes standard JavaScript numbers rather than claiming arbitrary-precision decimal arithmetic.
  - `console.log("Reconciliation result:", res)` expectation uses Node's actual `util.inspect` output format (`Reconciliation result: { updated: [ 'A06', 'A07' ], adjusted: [ 'A04', 'A05', 'A08' ] }`), not raw JSON.

---

## Missing Inputs, Assumptions & Pre-Recording Blockers

1. **Missing `./goals.md` file in workspace:** `./goals.md` was not present on disk; the approved goals content was supplied directly in chat. Confirm that the exact final **Goal** text approved in Studio matches the two-sentence string in `Reference: Preparation` before pasting it into TextEdit, TaskRecorder, and `Metadata.rtf`.
2. **Unstaged modification on `main`:** `git status` currently shows an unstaged formatting diff in `src/app/globals.css`. Restore it (`git checkout -- src/app/globals.css`) before pressing Record so the starting repository matches `main` (`13546e2`) cleanly.
3. **Database initial state not queried live:** `prisma/dev.db` exists on disk, but its current rows were not mutated or inspected at runtime. Run `npm run db:reset` on `main` during pre-flight (before starting the recording) to guarantee all 8 orders start with original `Math.floor` invoices.
4. **Provisional timing & typing pace:** Because no developer typing benchmark (WPM/CPM) or live dry-run timing was provided, durations (`46m15s`) and typing share (`~28%–33%` with IntelliSense + in-file `Cmd+C`/`Cmd+V`) are provisional estimates. Rehearse once with your actual setup and confirm total time and typing share before the final take.
5. **Studio metadata specifics:** Confirm the exact Studio `Domain` label and `Deliverables.zip` packaging preference (`final output 1` folder vs. files) against your current official task instructions before submission.
