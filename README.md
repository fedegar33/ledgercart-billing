# LedgerCart Billing

Internal storefront billing, order pricing, webhook preview, and invoice operations console built with Next.js 15 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, Prisma + SQLite, and Vitest.

## Stack

- **Framework**: Next.js 15 (App Router, React 19, TypeScript)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/postcss`, CSS-first `@theme inline`) + shadcn/ui
- **Database**: Prisma + SQLite (`file:./dev.db`)
- **Testing**: Vitest

## Getting Started

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

## Available Scripts

- `npm run dev` — start the Next.js development server
- `npm run build` — build the production bundle
- `npm test` — execute Vitest suites
- `npm run db:generate` — regenerate the Prisma Client types
- `npm run db:push` — push the Prisma schema to SQLite
- `npm run db:seed` — seed the catalog, orders, and invoices
- `npm run db:reset` — reset the SQLite database and re-run the seed script
