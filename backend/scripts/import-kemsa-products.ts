/**
 * Import KEMSA Products
 * One-off script to seed products from scripts/kemsa-products.json
 *
 * IMPORTANT: This uses the current DATABASE_URL, which in your setup
 * points at the production RDS. Run only when you are sure.
 */

import { PrismaClient, ProductCategory, ProductStatus } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

type SourceProduct = {
  productCode: string;
  nameRaw: string;
  packSizeRaw: string;
  shortName: string;
  genericName: string | null;
  strength: string | null;
  form: string | null;
  route: string | null;
  category: string;        // SOLID_ORAL, LIQUID_ORAL, INJECTION_IV_IM, etc.
  packUnit: string | null; // Pack, Bottle, Ampoule, etc.
  packQuantity: number | null;
};

// Map high-level functional category to legacy ProductCategory enum
function mapProductCategory(source: string): ProductCategory {
  switch (source) {
    case "SOLID_ORAL":
    case "LIQUID_ORAL":
    case "INJECTION_IV_IM":
    case "RESPIRATORY":
    case "OPHTHALMIC":
    case "TOPICAL_DERMAL":
    case "DISINFECTANT":
    case "NUTRITION":
      return ProductCategory.MEDICATION;
    case "DEVICE":
      return ProductCategory.MEDICAL_DEVICE;
    default:
      return ProductCategory.OTHER;
  }
}

async function main() {
  // Support both running from scripts/ and from dist/scripts/
  const possiblePaths = [
    path.join(__dirname, "kemsa-products.json"),
    path.join(process.cwd(), "scripts", "kemsa-products.json"),
    path.join(process.cwd(), "kemsa-products.json"),
  ];

  let inputPath: string | null = null;
  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      inputPath = possiblePath;
      break;
    }
  }

  if (!inputPath) {
    console.error(`❌ Cannot find kemsa-products.json in any of these locations:`);
    possiblePaths.forEach((p) => console.error(`   - ${p}`));
    process.exit(1);
  }

  console.log(`📂 Using KEMSA products file: ${inputPath}`);

  const raw = fs.readFileSync(inputPath, "utf8");
  const products: SourceProduct[] = JSON.parse(raw);

  console.log(`📦 Importing ${products.length} KEMSA products...`);

  // Use the primary admin as createdBy
  const admin = await prisma.user.findUnique({
    where: { email: "admin@medical.com" },
  });

  if (!admin) {
    console.error('❌ Could not find admin user with email "admin@medical.com".');
    process.exit(1);
  }

  let createdCount = 0;
  let skippedCount = 0;

  for (const p of products) {
    if (!p.productCode || p.productCode === "nan") {
      continue;
    }

    // Check if product already exists
    const existing = await prisma.product.findUnique({
      where: { sku: p.productCode },
    });

    if (existing) {
      skippedCount++;
      continue;
    }

    const productCategory = mapProductCategory(p.category);

    await prisma.product.create({
      data: {
        sku: p.productCode,
        name: p.shortName || p.nameRaw || p.productCode,
        description: p.nameRaw,
        category: productCategory,
        unit: p.packUnit || "Pack",
        manufacturer: null,
        unitPrice: 0,
        stockQuantity: 0,
        trackInventory: true,
        minStockLevel: 0,
        maxStockLevel: null,
        expiryDate: null,
        batchNumber: null,
        status: ProductStatus.ACTIVE,
        createdById: admin.id,
      },
    });

    createdCount++;
    if (createdCount % 50 === 0) {
      console.log(`   → Created ${createdCount} products so far...`);
    }
  }

  console.log(`✅ Import complete. Created ${createdCount} products, skipped ${skippedCount} existing.`);
}

main()
  .catch((err) => {
    console.error("❌ Import failed", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


