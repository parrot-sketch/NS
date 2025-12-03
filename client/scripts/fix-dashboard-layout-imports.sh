#!/bin/bash
# Script to fix DashboardLayout imports to use dynamic imports for SSR compatibility

find src/app -name "page.tsx" -type f | while read file; do
  # Skip files that already use dynamic imports
  if grep -q "dynamicImport\|dynamic from" "$file"; then
    continue
  fi
  
  # Skip files that don't import DashboardLayout
  if ! grep -q "DashboardLayout.*from.*@/components/layout" "$file"; then
    continue
  fi
  
  echo "Fixing: $file"
  
  # Create a temporary file with the fix
  cat > "$file.tmp" << 'EOF'
"use client";

import dynamicImport from "next/dynamic";
EOF
  
  # Extract the component imports (excluding DashboardLayout)
  grep -v "DashboardLayout" "$file" | grep -E "import.*from" | grep -v "use client" >> "$file.tmp"
  
  # Add the dynamic import for DashboardLayout
  echo "" >> "$file.tmp"
  echo "// Dynamically import DashboardLayout with SSR disabled to prevent icon serialization errors during build" >> "$file.tmp"
  echo "const DashboardLayout = dynamicImport(" >> "$file.tmp"
  echo "  () => import(\"@/components/layout\").then((mod) => ({ default: mod.DashboardLayout }))," >> "$file.tmp"
  echo "  { ssr: false }" >> "$file.tmp"
  echo ");" >> "$file.tmp"
  echo "" >> "$file.tmp"
  echo "// Force dynamic rendering to prevent prerendering errors with function component icons" >> "$file.tmp"
  echo "export const dynamic = 'force-dynamic';" >> "$file.tmp"
  echo "export const runtime = 'nodejs';" >> "$file.tmp"
  echo "" >> "$file.tmp"
  
  # Add the rest of the file (component code)
  grep -v "use client" "$file" | grep -v "import.*DashboardLayout" | grep -v "import.*from.*@/components/layout" | tail -n +2 >> "$file.tmp"
  
  mv "$file.tmp" "$file"
done

echo "Done fixing DashboardLayout imports"

