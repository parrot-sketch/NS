# 📘 Medical Inventory Management System - User Guide

## Table of Contents

1. [System Overview](#system-overview)
2. [Features & Functionalities](#features--functionalities)
3. [Getting Started](#getting-started)
4. [User Stories & Workflows](#user-stories--workflows)
5. [Module Guides](#module-guides)
6. [Troubleshooting](#troubleshooting)

---

## System Overview

### What is This System?

The Medical Inventory Management System is an enterprise-grade inventory management solution designed to help medical facilities and businesses manage their inventory, purchases, sales, and stock levels efficiently. The system provides real-time tracking, automated stock updates, and comprehensive reporting capabilities.

### Key Capabilities

- **📦 Inventory Management**: Track products, stock levels, and inventory adjustments
- **🛒 Purchase Management**: Manage vendors, purchase orders, bills, and payments
- **💰 Sales Management**: Handle customers, sales orders, invoices, and dispatches
- **📊 Real-time Dashboard**: Monitor KPIs, stock levels, and recent activities
- **👥 User Management**: Role-based access control and user administration
- **🔐 Security**: Enterprise-grade authentication and authorization

### System Architecture

- **Frontend**: Next.js 15 (React) with TypeScript
- **Backend**: NestJS (Node.js) with TypeScript
- **Database**: PostgreSQL
- **Authentication**: JWT with httpOnly cookies
- **API**: RESTful API with Swagger documentation

---

## Features & Functionalities

### ✅ Core Features (Fully Implemented)

#### 1. **Authentication & User Management**
- User registration and login
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- User profile management
- Account lockout after failed attempts
- Email verification (backend ready)
- Session management

#### 2. **Dashboard**
- Real-time KPIs (Total Products, Low Stock Items, Sales Orders, Invoices, Purchase Orders, Bills, Inventory Value)
- 7-day sales and purchase trends
- Recent activities feed
- Low stock alerts
- Quick action buttons
- Getting started wizard

#### 3. **Items/Products Management**
- Create, read, update, delete products
- Product categories, brands, manufacturers
- SKU and barcode management
- Stock quantity tracking
- Unit of measure
- Product search and filtering
- Item groups (variants)
- Product details with full specifications

#### 4. **Inventory Management**
- Real-time stock levels
- Inventory adjustments (increase/decrease stock)
- Stock history tracking
- Low stock alerts
- Stock value calculations

#### 5. **Purchase Management**
- **Vendors**: Create and manage supplier contacts
- **Purchase Orders**: Create, track, and manage purchase orders
- **Purchase Receives**: Record received goods (updates stock automatically)
- **Bills**: Record vendor bills and invoices
- **Payments**: Track payments made to vendors
- Purchase setup wizard

#### 6. **Sales Management**
- **Customers**: Create and manage customer contacts
- **Sales Orders**: Create and track sales orders
- **Invoices**: Generate and manage customer invoices
- Sales setup wizard

#### 7. **Dispatch Management**
- Create dispatches linked to sales orders
- Track dispatch status (Preparing, Packed, Shipped, In Transit, Delivered, etc.)
- Shipping information (carrier, tracking number, method)
- Delivery address and contact details
- Dispatch setup wizard

#### 8. **Accounts Management**
- Chart of accounts
- Account types (Asset, Liability, Equity, Revenue, Expense)
- Account setup wizard

---

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- Docker & Docker Compose (recommended)
- PostgreSQL 15.x (or use Docker)
- Redis 7.x (or use Docker)

### Installation Steps

#### Option 1: Docker (Recommended)

1. **Clone the repository** (if not already done)
   ```bash
   git clone <repository-url>
   cd parrot
   ```

2. **Start the backend**
   ```bash
   cd backend
   docker-compose up -d
   ```

3. **Start the frontend**
   ```bash
   cd ../client
   npm install
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000
   - API Documentation: http://localhost:4000/api

#### Option 2: Manual Setup

**Backend Setup:**
```bash
cd backend
npm install
cp .env.example .env  # Configure environment variables
npx prisma migrate dev
npx prisma generate
npm run build
npm run start:dev
```

**Frontend Setup:**
```bash
cd client
npm install
cp .env.example .env.local  # Configure environment variables
npm run dev
```

### Initial Setup Wizard

When you first log in, you'll see the **Getting Started** dashboard with setup wizards:

1. **Configure Inventory** → Set up products and stock
2. **Configure Purchases** → Add vendors and purchase workflows
3. **Configure Sales** → Add customers and sales workflows
4. **Dispatch Setup** → Learn about order fulfillment

Each wizard guides you through the essential setup steps.

---

## User Stories & Workflows

### Story 1: Setting Up Your First Product

**As a** new user  
**I want to** add my first product to the system  
**So that** I can start tracking inventory

**Steps:**
1. Navigate to **Items** → **Items** from the sidebar
2. Click **"New Item"** button
3. Fill in product details:
   - Product name
   - SKU (Stock Keeping Unit)
   - Category, Brand, Manufacturer
   - Unit of measure
   - Initial stock quantity
   - Unit price
   - Min/max stock levels
4. Click **"Create Item"**
5. Product is now available for use in orders and inventory

**Expected Result:** Product appears in the items list and can be used in purchase orders, sales orders, and inventory adjustments.

---

### Story 2: Recording a Purchase

**As a** procurement manager  
**I want to** record a purchase from a vendor  
**So that** stock is updated and bills are tracked

**Workflow:**
1. **Add Vendor** (if not exists)
   - Go to **Purchases** → **Vendors**
   - Click **"New Vendor"**
   - Fill vendor details (name, contact, address)
   - Save

2. **Create Purchase Order**
   - Go to **Purchases** → **Orders**
   - Click **"New Purchase Order"**
   - Select vendor
   - Add items with quantities
   - Set order date and expected delivery
   - Save

3. **Receive Purchase** (when goods arrive)
   - Go to **Purchases** → **Receives**
   - Click **"New Receive"**
   - Select the purchase order
   - Verify quantities received
   - Save → **Stock automatically increases** ✅

4. **Record Bill** (when invoice arrives)
   - Go to **Purchases** → **Bills**
   - Click **"New Bill"**
   - Link to purchase order or vendor
   - Add items and amounts
   - Set due date
   - Save

5. **Record Payment** (when paying vendor)
   - Go to **Purchases** → **Payments**
   - Click **"New Payment"**
   - Select bill or vendor
   - Enter payment amount and method
   - Save

**Expected Result:** Stock levels updated, purchase tracked end-to-end, bills and payments recorded.

---

### Story 3: Processing a Sale

**As a** sales manager  
**I want to** process a customer order  
**So that** inventory decreases and revenue is tracked

**Workflow:**
1. **Add Customer** (if not exists)
   - Go to **Sales** → **Customers**
   - Click **"New Customer"**
   - Fill customer details
   - Save

2. **Create Sales Order**
   - Go to **Sales** → **Orders**
   - Click **"New Sales Order"**
   - Select customer
   - Add items with quantities
   - Set order date
   - Save

3. **Create Invoice** (when ready to bill)
   - Go to **Sales** → **Invoices**
   - Click **"New Invoice"**
   - Select customer and sales order
   - Verify items and amounts
   - Set due date
   - Save

4. **Create Dispatch** (when shipping)
   - Go to **Dispatch**
   - Click **"New Dispatch"**
   - Select sales order
   - Add shipping details (carrier, tracking, method)
   - Add delivery address
   - Save → **Stock automatically decreases** ✅

**Expected Result:** Customer order processed, stock reduced, invoice generated, dispatch tracked.

---

### Story 4: Adjusting Inventory

**As an** inventory manager  
**I want to** correct stock discrepancies  
**So that** inventory records are accurate

**Workflow:**
1. Go to **Inventory** → **Adjustments**
2. Click **"New Adjustment"**
3. Fill adjustment details:
   - Adjustment date
   - Reason (e.g., "Stock count discrepancy", "Damage")
4. Add items to adjust:
   - Select product
   - System shows current stock
   - Enter new stock quantity
   - System calculates change (increase/decrease)
   - Add item-specific reason (optional)
5. Add notes (optional)
6. Click **"Create Adjustment"**
7. **Stock is immediately updated** ✅

**Expected Result:** Stock quantities corrected, adjustment history recorded, inventory accurate.

---

### Story 5: Monitoring Dashboard

**As a** manager  
**I want to** see an overview of business operations  
**So that** I can make informed decisions

**What You See:**
- **KPIs**: Total products, low stock items, sales orders, invoices, purchase orders, bills, inventory value
- **Trends**: 7-day sales and purchase charts
- **Low Stock Alerts**: Products below minimum stock level
- **Recent Activities**: Latest transactions across all modules
- **Quick Actions**: Fast access to common tasks

**How to Use:**
1. Log in → Dashboard is the home page
2. Review KPIs for quick insights
3. Click on any KPI card to see details
4. Use quick actions for common tasks
5. Check recent activities for latest updates

**Expected Result:** Real-time visibility into business operations and inventory status.

---

### Story 6: Managing Users

**As an** administrator  
**I want to** manage system users  
**So that** access is controlled and secure

**Workflow:**
1. Go to **Users** from sidebar
2. **Add User**:
   - Click **"New User"**
   - Fill user details (name, email, role)
   - Set password
   - Assign role and permissions
   - Save
3. **Edit User**:
   - Click on user from list
   - Click **"Edit"**
   - Update details or permissions
   - Save
4. **View User Details**:
   - Click on user from list
   - See full profile and activity

**Expected Result:** Users managed with appropriate access levels.

---

## Module Guides

### Items Module

**Purpose:** Manage your product catalog

**Features:**
- Create products with full specifications
- Organize by categories, brands, manufacturers
- Track stock levels and pricing
- Create item groups (variants)

**Key Pages:**
- `/items` - View all items
- `/items/new` - Create new item
- `/items/[id]` - View item details
- `/items/[id]/edit` - Edit item
- `/items/groups` - Manage item groups

**User Story:** See "Story 1: Setting Up Your First Product"

---

### Inventory Module

**Purpose:** Manage stock levels and adjustments

**Features:**
- View real-time stock levels
- Create inventory adjustments
- Track stock history
- Low stock alerts

**Key Pages:**
- `/inventory/adjustments` - View all adjustments
- `/inventory/adjustments/new` - Create adjustment
- `/inventory/adjustments/[id]` - View adjustment details

**User Story:** See "Story 4: Adjusting Inventory"

---

### Purchases Module

**Purpose:** Manage procurement and vendor relationships

**Features:**
- Vendor management
- Purchase order creation and tracking
- Purchase receiving (updates stock)
- Bill recording
- Payment tracking

**Key Pages:**
- `/purchases/vendors` - Manage vendors
- `/purchases/orders` - Purchase orders
- `/purchases/receives` - Record received goods
- `/purchases/bills` - Vendor bills
- `/purchases/payments` - Payments made
- `/purchases/setup` - Setup wizard

**User Story:** See "Story 2: Recording a Purchase"

---

### Sales Module

**Purpose:** Manage customer relationships and sales

**Features:**
- Customer management
- Sales order creation
- Invoice generation
- Sales tracking

**Key Pages:**
- `/sales/customers` - Manage customers
- `/sales/orders` - Sales orders
- `/sales/invoices` - Customer invoices
- `/sales/setup` - Setup wizard

**User Story:** See "Story 3: Processing a Sale"

---

### Dispatch Module

**Purpose:** Track order fulfillment and delivery

**Features:**
- Create dispatches from sales orders
- Track dispatch status
- Shipping information
- Delivery tracking

**Key Pages:**
- `/dispatch` - View all dispatches
- `/dispatch/new` - Create dispatch
- `/dispatch/[id]` - View dispatch details
- `/dispatch/[id]/edit` - Edit dispatch
- `/dispatch/setup` - Setup wizard

**User Story:** Part of "Story 3: Processing a Sale"

---

### Accounts Module

**Purpose:** Manage chart of accounts for accounting

**Features:**
- View chart of accounts
- Create custom accounts
- Account types (Asset, Liability, Equity, Revenue, Expense)

**Key Pages:**
- `/accounts` - View all accounts
- `/accounts/new` - Create account
- `/accounts/[id]` - View account details
- `/accounts/setup` - Setup wizard

---

### Dashboard

**Purpose:** Overview of business operations

**Features:**
- Real-time KPIs
- Sales and purchase trends
- Low stock alerts
- Recent activities
- Quick actions

**Key Pages:**
- `/` - Main dashboard

**User Story:** See "Story 5: Monitoring Dashboard"

---

## Troubleshooting

### Common Issues

#### 1. **Cannot Log In**
- **Check:** Email and password are correct
- **Check:** Account is not locked (too many failed attempts)
- **Solution:** Wait 15 minutes or contact administrator

#### 2. **Stock Not Updating**
- **Check:** Purchase receive was completed
- **Check:** Dispatch was created for sales
- **Check:** Adjustment was saved
- **Solution:** Verify transaction was completed successfully

#### 3. **404 Errors**
- **Check:** Navigation link points to implemented feature
- **Solution:** Use only features shown in navigation (unimplemented features are hidden)

#### 4. **Data Not Loading**
- **Check:** Backend is running
- **Check:** Database connection
- **Check:** Network connectivity
- **Solution:** Restart backend service

#### 5. **Form Validation Errors**
- **Check:** All required fields are filled
- **Check:** Data format is correct (dates, numbers)
- **Solution:** Review error messages and correct input

### Getting Help

- Check API documentation: http://localhost:4000/api
- Review system logs
- Contact system administrator

---

## Quick Reference

### Navigation Structure

```
Dashboard (/)
├── Items
│   ├── Items (/items)
│   └── Item Groups (/items/groups)
├── Inventory
│   └── Adjustments (/inventory/adjustments)
├── Sales
│   ├── Customers (/sales/customers)
│   ├── Sales Orders (/sales/orders)
│   └── Invoices (/sales/invoices)
├── Purchases
│   ├── Vendors (/purchases/vendors)
│   ├── Purchase Orders (/purchases/orders)
│   ├── Receives (/purchases/receives)
│   ├── Bills (/purchases/bills)
│   └── Payments (/purchases/payments)
├── Dispatch (/dispatch)
├── Accounts (/accounts)
└── Users (/users)
```

### Stock Update Triggers

- ✅ **Stock Increases**: Purchase Receive
- ✅ **Stock Decreases**: Dispatch
- ✅ **Stock Adjusts**: Inventory Adjustment

### Common Workflows

1. **New Product Setup**: Items → New Item → Fill details → Save
2. **Purchase Flow**: Vendors → Orders → Receives → Bills → Payments
3. **Sales Flow**: Customers → Sales Orders → Invoices → Dispatch
4. **Stock Correction**: Inventory → Adjustments → New Adjustment → Save

---

## Conclusion

This system provides comprehensive inventory management capabilities for medical facilities and businesses. Follow the user stories and module guides to get the most out of the system.

For technical documentation, see:
- Backend README: `/backend/README.md`
- Frontend README: `/client/README.md`
- API Documentation: http://localhost:4000/api

**Happy Managing! 🎉**

