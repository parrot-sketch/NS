/**
 * Database Seed Script
 * Creates test users for authentication testing
 */

import {
  PrismaClient,
  UserRole,
  BrandStatus,
  ManufacturerStatus,
  CategoryStatus,
  UnitType,
  AccountType,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Hash password for test users (password: TestPassword123!)
  const hashedPassword = await bcrypt.hash('TestPassword123!', 10);

  // Test users with different roles
  const testUsers = [
    {
      email: 'admin@medical.com',
      passwordHash: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
      department: 'Administration',
      isActive: true,
      emailVerified: true,
      emailVerificationToken: null,
    },
    // Additional seeded admin account
    {
      email: 'admin2@medical.com',
      passwordHash: hashedPassword,
      firstName: 'Admin2',
      lastName: 'User',
      role: UserRole.ADMIN,
      department: 'Administration',
      isActive: true,
      emailVerified: true,
      emailVerificationToken: null,
    },
    {
      email: 'manager@medical.com',
      passwordHash: hashedPassword,
      firstName: 'Manager',
      lastName: 'User',
      role: UserRole.MANAGER,
      department: 'Operations',
      isActive: true,
      emailVerified: true,
      emailVerificationToken: null,
    },
    {
      email: 'staff@medical.com',
      passwordHash: hashedPassword,
      firstName: 'Staff',
      lastName: 'User',
      role: UserRole.STAFF,
      department: 'Inventory',
      isActive: true,
      emailVerified: true,
      emailVerificationToken: null,
    },
    {
      email: 'viewer@medical.com',
      passwordHash: hashedPassword,
      firstName: 'Viewer',
      lastName: 'User',
      role: UserRole.VIEWER,
      department: 'Reports',
      isActive: true,
      emailVerified: true,
      emailVerificationToken: null,
    },
  ];

  // Create or update test users
  for (const userData of testUsers) {
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        passwordHash: userData.passwordHash,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        department: userData.department,
        isActive: userData.isActive,
        emailVerified: userData.emailVerified,
        emailVerificationToken: userData.emailVerificationToken,
      },
      create: userData,
    });

    console.log(`✅ ${userData.role} user created/updated: ${user.email}`);
  }

  console.log('\n🏷  Seeding Brands...');
  const brandData = [
    {
      name: 'Parrot Medical',
      code: 'PARROT',
      country: 'USA',
      status: BrandStatus.ACTIVE,
      description: 'Primary in-house brand for medical supplies.',
    },
    {
      name: 'Zenith Health',
      code: 'ZENITH',
      country: 'Germany',
      status: BrandStatus.ACTIVE,
      description: 'Premium European medical devices.',
    },
  ];

  for (const brand of brandData) {
    await prisma.brand.upsert({
      where: { name: brand.name },
      update: brand,
      create: {
        ...brand,
        certifications: [],
      },
    });
    console.log(`✅ Brand ready: ${brand.name}`);
  }

  console.log('\n🏭  Seeding Manufacturers...');
  const manufacturerData = [
    {
      name: 'Global Med Manufacturing',
      code: 'GMM',
      country: 'USA',
      email: 'contact@gmm.com',
      complianceStatus: 'Compliant',
      status: ManufacturerStatus.ACTIVE,
    },
    {
      name: 'SterileTech Labs',
      code: 'STLAB',
      country: 'Netherlands',
      email: 'support@steriletech.com',
      complianceStatus: 'Compliant',
      status: ManufacturerStatus.ACTIVE,
    },
  ];

  for (const manufacturer of manufacturerData) {
    await prisma.manufacturer.upsert({
      where: { name: manufacturer.name },
      update: manufacturer,
      create: {
        ...manufacturer,
        certifications: [],
      },
    });
    console.log(`✅ Manufacturer ready: ${manufacturer.name}`);
  }

  console.log('\n🗂  Seeding Categories...');
  const categoryData = [
    { name: 'Medication', code: 'MEDICATION' },
    { name: 'Medical Devices', code: 'MEDICAL_DEVICE' },
    { name: 'Consumables', code: 'CONSUMABLE' },
    { name: 'Equipment', code: 'EQUIPMENT' },
    { name: 'Supplies', code: 'SUPPLY' },
    { name: 'Other', code: 'OTHER' },
  ];

  for (const category of categoryData) {
    await prisma.category.upsert({
      where: { code: category.code },
      update: { name: category.name, status: CategoryStatus.ACTIVE },
      create: {
        name: category.name,
        code: category.code,
        status: CategoryStatus.ACTIVE,
      },
    });
    console.log(`✅ Category ready: ${category.name}`);
  }

  console.log('\n📏  Seeding Units of Measure...');
  const unitsData = [
    { name: 'Piece', code: 'PCS', symbol: 'pcs', type: UnitType.COUNT },
    { name: 'Box', code: 'BOX', symbol: 'box', type: UnitType.COUNT },
    { name: 'Pack', code: 'PACK', symbol: 'pack', type: UnitType.COUNT },
    { name: 'Bottle', code: 'BOTTLE', symbol: 'bottle', type: UnitType.COUNT },
    { name: 'Vial', code: 'VIAL', symbol: 'vial', type: UnitType.COUNT },
    { name: 'Milliliter', code: 'ML', symbol: 'mL', type: UnitType.VOLUME, baseUnit: 'mL' },
    { name: 'Liter', code: 'L', symbol: 'L', type: UnitType.VOLUME, baseUnit: 'L' },
    { name: 'Gram', code: 'G', symbol: 'g', type: UnitType.WEIGHT, baseUnit: 'g' },
    { name: 'Kilogram', code: 'KG', symbol: 'kg', type: UnitType.WEIGHT, baseUnit: 'kg' },
    { name: 'Pound', code: 'LB', symbol: 'lb', type: UnitType.WEIGHT, baseUnit: 'lb' },
  ];

  for (const unit of unitsData) {
    await prisma.unitOfMeasure.upsert({
      where: { code: unit.code },
      update: unit,
      create: unit,
    });
    console.log(`✅ Unit ready: ${unit.name}`);
  }

  console.log('\n💰 Seeding Chart of Accounts...');
  const accountsData = [
    // ASSETS (1000-1999)
    { code: '1200', name: 'Inventory Asset', type: AccountType.ASSET, description: 'Current inventory value' },
    { code: '1300', name: 'Accounts Receivable', type: AccountType.ASSET, description: 'Amounts owed by customers' },
    { code: '1400', name: 'Cash', type: AccountType.ASSET, description: 'Cash and cash equivalents' },
    
    // LIABILITIES (2000-2999)
    { code: '2000', name: 'Accounts Payable', type: AccountType.LIABILITY, description: 'Amounts owed to suppliers' },
    { code: '2100', name: 'Accrued Expenses', type: AccountType.LIABILITY, description: 'Accrued liabilities' },
    
    // REVENUE (4000-4999)
    { code: '4000', name: 'Sales Revenue', type: AccountType.REVENUE, description: 'Revenue from product sales' },
    { code: '4100', name: 'Service Revenue', type: AccountType.REVENUE, description: 'Revenue from services' },
    { code: '4200', name: 'Other Income', type: AccountType.REVENUE, description: 'Other revenue sources' },
    
    // EXPENSES (5000-5999)
    { code: '5000', name: 'Cost of Goods Sold', type: AccountType.EXPENSE, description: 'Direct costs of products sold' },
    { code: '5100', name: 'Purchase Expenses', type: AccountType.EXPENSE, description: 'Expenses from purchasing inventory' },
    { code: '5200', name: 'Operating Expenses', type: AccountType.EXPENSE, description: 'General operating expenses' },
  ];

  for (const account of accountsData) {
    await prisma.account.upsert({
      where: { code: account.code },
      update: account,
      create: account,
    });
    console.log(`✅ Account ready: ${account.code} - ${account.name}`);
  }

  console.log('\n📋 Test Credentials:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  testUsers.forEach((user) => {
    console.log(`\n👤 ${user.role} User:`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Password: TestPassword123!`);
    console.log(`   Name: ${user.firstName} ${user.lastName}`);
    console.log(`   Department: ${user.department}`);
  });
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log('✅ Database seed completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });



