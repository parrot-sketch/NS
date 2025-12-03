#!/bin/bash
# Script to wrap useSearchParams pages in Suspense
# This fixes Next.js prerendering errors

# List of pages that need fixing (add more as needed)
PAGES=(
  "src/app/items/new/page.tsx"
  "src/app/purchases/bills/new/page.tsx"
  "src/app/purchases/vendors/new/page.tsx"
  "src/app/purchases/payments/new/page.tsx"
  "src/app/purchases/receives/new/page.tsx"
  "src/app/sales/invoices/new/page.tsx"
  "src/app/sales/orders/new/page.tsx"
  "src/app/sales/customers/new/page.tsx"
  "src/app/dispatch/new/page.tsx"
  "src/app/inventory/adjustments/new/page.tsx"
)

echo "Note: This script lists pages that need Suspense wrapping for useSearchParams"
echo "Pages to fix: ${#PAGES[@]}"

