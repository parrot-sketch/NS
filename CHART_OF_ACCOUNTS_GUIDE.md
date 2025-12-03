# 📊 Chart of Accounts: Complete Setup Guide for Medical Facilities

## 🎯 What is a Chart of Accounts?

A **Chart of Accounts (COA)** is a structured list of all financial accounts used by an organization. Think of it as the "filing system" for your financial transactions. Every financial activity (sales, purchases, expenses) must be categorized into specific accounts.

### Why Medical Facilities Need This

In a medical inventory system, accounts serve multiple critical purposes:

1. **Financial Tracking**: Track revenue from sales, costs of purchases, and inventory value
2. **Compliance**: Required for financial reporting, tax filing, and regulatory compliance
3. **Decision Making**: Understand profitability, cost centers, and financial health
4. **Integration**: Connect inventory operations to accounting systems

---

## 📋 Account Types Explained

### 1. **ASSET Accounts** (1000-1999)
**Purpose**: Things you OWN that have value

**Medical Facility Examples:**
- `1200 - Inventory Asset`: Current value of all medical supplies in stock
- `1300 - Accounts Receivable`: Money owed by patients/insurance companies
- `1400 - Cash`: Cash and bank accounts
- `1500 - Medical Equipment`: Value of medical devices and equipment

**Why It Matters**: 
- When you receive inventory (Purchase Receive), it increases your `Inventory Asset`
- When you sell items, inventory decreases and `Accounts Receivable` or `Cash` increases

### 2. **LIABILITY Accounts** (2000-2999)
**Purpose**: Money you OWE to others

**Medical Facility Examples:**
- `2100 - Accounts Payable`: Money owed to vendors/suppliers
- `2200 - Accrued Expenses`: Expenses incurred but not yet paid
- `2300 - Short-term Debt`: Loans and credit lines

**Why It Matters**:
- When you create a Bill, it increases `Accounts Payable`
- When you make a Payment, it decreases `Accounts Payable` and decreases `Cash`

### 3. **REVENUE Accounts** (4000-4999)
**Purpose**: Money you EARN from operations

**Medical Facility Examples:**
- `4100 - Sales Revenue`: Revenue from selling medical supplies
- `4200 - Service Revenue`: Revenue from medical services
- `4300 - Insurance Reimbursements`: Payments from insurance companies

**Why It Matters**:
- When you sell a product, the revenue is tracked in a Revenue account
- Each product can have a `salesAccountId` that specifies which revenue account to use

### 4. **EXPENSE Accounts** (5000-5999)
**Purpose**: Money you SPEND on operations

**Medical Facility Examples:**
- `5100 - Cost of Goods Sold (COGS)`: Cost of inventory items sold
- `5200 - Purchase Expenses`: Cost of purchasing inventory
- `5300 - Operating Expenses`: Rent, utilities, salaries
- `5400 - Medical Supplies Expense`: Direct cost of medical supplies used

**Why It Matters**:
- When you purchase inventory, the cost is tracked in an Expense account
- Each product can have a `purchaseAccountId` that specifies which expense account to use

### 5. **EQUITY Accounts** (3000-3999)
**Purpose**: Owner's stake in the business

**Medical Facility Examples:**
- `3100 - Owner's Equity`: Initial investment
- `3200 - Retained Earnings`: Profits kept in the business

**Why It Matters**:
- Tracks the net worth of the facility
- Less commonly used in day-to-day inventory operations

---

## 🔗 How Accounts Connect to Inventory Operations

### The Flow:

```
1. PURCHASE ORDER
   └── Creates a commitment to buy

2. PURCHASE RECEIVE
   └── Inventory arrives
   └── Inventory Asset (1200) INCREASES
   └── Accounts Payable (2100) INCREASES (if not paid immediately)

3. BILL
   └── Vendor invoice received
   └── Purchase Expense (5200) INCREASES
   └── Accounts Payable (2100) INCREASES

4. PAYMENT
   └── Pay the bill
   └── Cash (1400) DECREASES
   └── Accounts Payable (2100) DECREASES

5. SALE (Future)
   └── Sell inventory item
   └── Inventory Asset (1200) DECREASES
   └── COGS (5100) INCREASES
   └── Sales Revenue (4100) INCREASES
   └── Cash (1400) or Accounts Receivable (1300) INCREASES
```

### Product Account Mapping:

Each product/item in your system can be linked to three accounts:

1. **Sales Account** (`salesAccountId`):
   - Which revenue account to credit when this item is sold
   - Example: "Aspirin 100mg" → `4100 - Sales Revenue`

2. **Purchase Account** (`purchaseAccountId`):
   - Which expense account to debit when this item is purchased
   - Example: "Aspirin 100mg" → `5200 - Purchase Expenses`

3. **Inventory Account** (`inventoryAccountId`):
   - Which asset account tracks the value of this item in stock
   - Example: "Aspirin 100mg" → `1200 - Inventory Asset`

---

## 🏥 Setting Up Accounts for a Medical Facility: Step-by-Step

### Scenario: "City Medical Clinic"
A medium-sized medical clinic that:
- Sells medical supplies to patients
- Purchases from medical suppliers
- Tracks inventory of medications and supplies
- Needs to report to insurance companies

### Step 1: Core Asset Accounts

**1200 - Inventory Asset**
- **Purpose**: Track the current value of all medical inventory
- **Used by**: All products (medications, supplies, equipment)
- **Why**: When inventory is received, this account increases. When sold, it decreases.

**1300 - Accounts Receivable**
- **Purpose**: Track money owed by patients/insurance
- **Used by**: Sales transactions (future)
- **Why**: When you bill a patient, this increases until payment is received.

**1400 - Cash**
- **Purpose**: Track cash and bank balances
- **Used by**: All cash transactions
- **Why**: Payments, receipts, and expenses affect this account.

### Step 2: Core Liability Accounts

**2100 - Accounts Payable**
- **Purpose**: Track money owed to vendors
- **Used by**: Bills from suppliers
- **Why**: When you receive a bill, this increases. When you pay, it decreases.

### Step 3: Revenue Accounts

**4100 - Sales Revenue - Medical Supplies**
- **Purpose**: Revenue from selling medical supplies to patients
- **Used by**: Products like bandages, syringes, over-the-counter medications
- **Why**: Tracks income from product sales

**4200 - Service Revenue - Medical Services**
- **Purpose**: Revenue from medical consultations and procedures
- **Used by**: Services (not inventory items)
- **Why**: Separates product sales from service revenue

**4300 - Insurance Reimbursements**
- **Purpose**: Payments received from insurance companies
- **Used by**: Insurance claims
- **Why**: Tracks third-party payer revenue separately

### Step 4: Expense Accounts

**5100 - Cost of Goods Sold (COGS)**
- **Purpose**: Direct cost of inventory items sold
- **Used by**: Products when sold
- **Why**: When you sell inventory, the cost is recorded here (inventory value decreases, COGS increases)

**5200 - Purchase Expenses**
- **Purpose**: Cost of purchasing inventory
- **Used by**: Products when purchased
- **Why**: Tracks the cost of acquiring inventory

**5300 - Operating Expenses**
- **Purpose**: General business expenses (rent, utilities, salaries)
- **Used by**: Non-inventory expenses
- **Why**: Separates inventory costs from operational costs

**5400 - Medical Supplies Expense**
- **Purpose**: Cost of medical supplies used internally (not sold)
- **Used by**: Internal use items
- **Why**: Tracks supplies consumed by the facility itself

---

## 📝 Account Setup Best Practices

### 1. **Use Standard Numbering**
- **1000-1999**: Assets
- **2000-2999**: Liabilities
- **3000-3999**: Equity
- **4000-4999**: Revenue
- **5000-5999**: Expenses

### 2. **Keep Codes Consistent**
- Use 4-digit codes
- Leave gaps for future accounts (e.g., 1200, 1210, 1220 instead of 1200, 1201, 1202)
- Group related accounts together

### 3. **Use Descriptive Names**
- Clear, specific names: "Sales Revenue - Medical Supplies" not just "Revenue"
- Include context: "Inventory Asset - Medications" vs "Inventory Asset - Equipment"

### 4. **Set Up Parent Accounts**
- Create parent accounts for grouping
- Example: "4000 - Revenue" as parent, with "4100 - Sales Revenue" as child
- Helps with financial reporting and organization

### 5. **Link Products to Accounts**
- When creating products, assign:
  - Sales Account (where revenue goes)
  - Purchase Account (where purchase costs go)
  - Inventory Account (where inventory value is tracked)

---

## 🎯 Real-World Example: Setting Up "City Medical Clinic"

### Accounts to Create:

```
ASSETS (1000-1999)
├── 1200 - Inventory Asset
│   ├── 1210 - Inventory Asset - Medications
│   ├── 1220 - Inventory Asset - Medical Supplies
│   └── 1230 - Inventory Asset - Equipment
├── 1300 - Accounts Receivable
├── 1400 - Cash
└── 1500 - Medical Equipment

LIABILITIES (2000-2999)
└── 2100 - Accounts Payable

REVENUE (4000-4999)
├── 4100 - Sales Revenue - Medical Supplies
├── 4200 - Service Revenue - Medical Services
└── 4300 - Insurance Reimbursements

EXPENSES (5000-5999)
├── 5100 - Cost of Goods Sold (COGS)
├── 5200 - Purchase Expenses
├── 5300 - Operating Expenses
└── 5400 - Medical Supplies Expense
```

### Product Configuration Example:

**Product: "Aspirin 100mg Tablets"**
- **Sales Account**: `4100 - Sales Revenue - Medical Supplies`
  - When sold to a patient, revenue goes here
- **Purchase Account**: `5200 - Purchase Expenses`
  - When purchased from supplier, cost goes here
- **Inventory Account**: `1210 - Inventory Asset - Medications`
  - Current stock value is tracked here

**Product: "Surgical Gloves - Box of 100"**
- **Sales Account**: `4100 - Sales Revenue - Medical Supplies`
- **Purchase Account**: `5200 - Purchase Expenses`
- **Inventory Account**: `1220 - Inventory Asset - Medical Supplies`

---

## 🔍 Understanding the Financial Impact

### When You Receive Inventory:

```
Purchase Receive: 100 units of Aspirin @ $5/unit = $500

Accounting Impact:
├── Inventory Asset (1210) +$500  (You now own $500 worth of inventory)
└── Accounts Payable (2100) +$500  (You owe $500 to the vendor)
```

### When You Pay the Bill:

```
Payment: $500 to vendor

Accounting Impact:
├── Cash (1400) -$500              (Cash decreases)
└── Accounts Payable (2100) -$500  (Debt decreases)
```

### When You Sell Inventory (Future):

```
Sale: 10 units of Aspirin @ $8/unit = $80

Accounting Impact:
├── Inventory Asset (1210) -$50     (Cost: 10 × $5 = $50)
├── COGS (5100) +$50                (Cost of what you sold)
├── Sales Revenue (4100) +$80       (Revenue from sale)
└── Cash (1400) or A/R (1300) +$80  (Payment received or owed)
```

---

## ✅ Setup Checklist for Medical Facilities

- [ ] Create core Asset accounts (Inventory, Cash, A/R)
- [ ] Create core Liability accounts (A/P)
- [ ] Create Revenue accounts (Sales, Services, Insurance)
- [ ] Create Expense accounts (COGS, Purchase, Operating)
- [ ] Set up parent accounts for organization
- [ ] Link products to appropriate accounts
- [ ] Verify account codes follow numbering scheme
- [ ] Test with a sample purchase receive
- [ ] Test with a sample bill and payment
- [ ] Review financial reports to ensure accounts are working

---

## 🚀 Next Steps

1. **Review Default Accounts**: The system comes with pre-configured accounts
2. **Customize for Your Facility**: Add facility-specific accounts
3. **Link Products**: Assign accounts to each product
4. **Test Workflow**: Create a purchase order → receive → bill → payment
5. **Monitor**: Review financial reports regularly

---

## 💡 Key Takeaways

1. **Accounts are the foundation** of financial tracking in inventory systems
2. **Each transaction affects multiple accounts** (double-entry bookkeeping)
3. **Products must be linked to accounts** for proper financial tracking
4. **Account structure should match your business model** (medical facility needs differ from retail)
5. **Proper setup enables accurate financial reporting** and compliance

---

Ready to set up your medical facility's Chart of Accounts? Let's do it step by step! 🏥



