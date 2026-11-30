import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "LedgerCart Billing",
  description:
    "Internal storefront billing, order pricing, and invoice operations console",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <header className="sticky top-0 z-20 border-b bg-card">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground whitespace-nowrap"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ReceiptText className="size-4" />
              </span>
              <span>LedgerCart Billing</span>
            </Link>
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-3 text-sm sm:gap-5"
            >
              <Link
                href="/"
                className="font-medium whitespace-nowrap text-foreground transition-colors hover:text-muted-foreground"
              >
                Orders
              </Link>
              <span className="inline-flex items-center rounded-md border bg-muted px-2 py-0.5 font-mono text-xs whitespace-nowrap text-muted-foreground">
                <span className="sm:hidden">USD</span>
                <span className="hidden sm:inline">USD · Finance Ops</span>
              </span>
            </nav>
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
        >
          {children}
        </main>
      </body>
    </html>
  );
}
