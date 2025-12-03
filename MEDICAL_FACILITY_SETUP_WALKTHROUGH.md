# 🏥 Medical Facility Account Setup: Step-by-Step Walkthrough

## Scenario: Setting Up "City Medical Clinic"

**Facility Type**: Medium-sized medical clinic  
**Operations**: 
- Sells medical supplies to patients
- Purchases from medical suppliers
- Tracks medications, supplies, and equipment
- Needs insurance reimbursement tracking

---

## 📋 Step 1: Review Default Accounts

Your system comes with these **pre-configured accounts**:

### ✅ Already Available:

**ASSETS:**
- `1200 - Inventory Asset` ✅ (Tracks inventory value)
- `1300 - Accounts Receivable` ✅ (Money owed by patients)
- `1400 - Cash` ✅ (Cash and bank accounts)

**LIABILITIES:**
- `2000 - Accounts Payable` ✅ (Money owed to vendors)
- `2100 - Accrued Expenses` ✅ (Other liabilities)

**REVENUE:**
- `4000 - Sales Revenue` ✅ (Product sales)
- `4100 - Service Revenue` ✅ (Medical services)
- `4200 - Other Income` ✅ (Other revenue)

**EXPENSES:**
- `5000 - Cost of Goods Sold` ✅ (COGS)
- `5100 - Purchase Expenses` ✅ (Purchase costs)
- `5200 - Operating Expenses` ✅ (General expenses)

---

## 🎯 Step 2: Identify What's Missing for Medical Facility

For a medical facility, you might want to add:

### Additional Accounts Needed:

1. **More Specific Inventory Accounts** (for better tracking):
   - `1210 - Inventory Asset - Medications`
   - `1220 - Inventory Asset - Medical Supplies`
   - `1230 - Inventory Asset - Equipment`

2. **Medical-Specific Revenue**:
   - `4300 - Insurance Reimbursements` (Payments from insurance)

3. **Medical-Specific Expenses**:
   - `5300 - Medical Supplies Expense` (Internal use supplies)

---

## 📝 Step 3: Create Additional Accounts

### Account 1: Inventory Asset - Medications

**Why**: Separate medication inventory from other supplies for better tracking

**Setup**:
- **Code**: `1210`
- **Name**: `Inventory Asset - Medications`
- **Type**: `ASSET`
- **Parent**: `1200 - Inventory Asset` (optional, for hierarchy)
- **Description**: "Current value of medication inventory"

**When Used**: 
- When you create a medication product (e.g., "Aspirin 100mg"), assign this as the `inventoryAccountId`
- When inventory is received, this account increases

---

### Account 2: Inventory Asset - Medical Supplies

**Why**: Track non-medication supplies separately

**Setup**:
- **Code**: `1220`
- **Name**: `Inventory Asset - Medical Supplies`
- **Type**: `ASSET`
- **Parent**: `1200 - Inventory Asset` (optional)
- **Description**: "Current value of medical supplies inventory (bandages, gloves, etc.)"

**When Used**:
- Assign to products like "Surgical Gloves", "Bandages", "Syringes"
- Tracks the value of these items in stock

---

### Account 3: Insurance Reimbursements

**Why**: Medical facilities often receive payments from insurance companies separately from direct patient payments

**Setup**:
- **Code**: `4300`
- **Name**: `Insurance Reimbursements`
- **Type**: `REVENUE`
- **Parent**: None (or `4000 - Sales Revenue` if you want hierarchy)
- **Description**: "Revenue from insurance company payments"

**When Used**:
- For tracking third-party payer revenue
- Helps with insurance reporting and reconciliation

---

### Account 4: Medical Supplies Expense

**Why**: Track costs of supplies used internally (not sold to patients)

**Setup**:
- **Code**: `5300`
- **Name**: `Medical Supplies Expense`
- **Type**: `EXPENSE`
- **Parent**: `5200 - Operating Expenses` (optional)
- **Description**: "Cost of medical supplies consumed internally"

**When Used**:
- For items used by the facility itself (not sold)
- Example: Gloves used during procedures, supplies used in-house

---

## 🔗 Step 4: Link Accounts to Products

### Example Product Setup: "Aspirin 100mg Tablets"

When creating this product, you'll assign three accounts:

1. **Sales Account**: `4000 - Sales Revenue`
   - **Why**: When a patient buys Aspirin, revenue goes here
   - **Impact**: Every sale increases this account

2. **Purchase Account**: `5100 - Purchase Expenses`
   - **Why**: When you buy Aspirin from a supplier, the cost goes here
   - **Impact**: Every purchase increases this account

3. **Inventory Account**: `1210 - Inventory Asset - Medications`
   - **Why**: The current stock value of Aspirin is tracked here
   - **Impact**: When received, this increases. When sold, this decreases.

### Example Product Setup: "Surgical Gloves - Box of 100"

1. **Sales Account**: `4000 - Sales Revenue`
   - Revenue from selling gloves to patients

2. **Purchase Account**: `5100 - Purchase Expenses`
   - Cost of purchasing gloves from supplier

3. **Inventory Account**: `1220 - Inventory Asset - Medical Supplies`
   - Current stock value of gloves

---

## 💰 Step 5: Understanding the Financial Flow

### Scenario: Purchase and Receive Inventory

**Step 1: Create Purchase Order**
- Order 100 boxes of Aspirin @ $5/box = $500
- **No accounting impact yet** (just a commitment)

**Step 2: Receive Inventory**
- 100 boxes arrive
- **Accounting Impact**:
  ```
  Inventory Asset - Medications (1210): +$500
  Accounts Payable (2000): +$500
  ```
- **Why**: You now own $500 worth of inventory, and you owe $500

**Step 3: Receive Bill from Vendor**
- Bill for $500 arrives
- **Accounting Impact**:
  ```
  Purchase Expenses (5100): +$500
  Accounts Payable (2000): +$500
  ```
- **Why**: The expense is recorded, and you still owe $500

**Step 4: Make Payment**
- Pay $500 to vendor
- **Accounting Impact**:
  ```
  Cash (1400): -$500
  Accounts Payable (2000): -$500
  ```
- **Why**: Cash decreases, debt is paid

### Scenario: Sell Inventory (Future Feature)

**Step 1: Sell to Patient**
- Sell 10 boxes of Aspirin @ $8/box = $80
- **Accounting Impact**:
  ```
  Inventory Asset - Medications (1210): -$50 (cost: 10 × $5)
  Cost of Goods Sold (5000): +$50
  Sales Revenue (4000): +$80
  Cash (1400) or Accounts Receivable (1300): +$80
  ```
- **Why**: 
  - Inventory decreases by cost ($50)
  - COGS increases (expense)
  - Revenue increases ($80)
  - Cash or A/R increases (payment)

---

## ✅ Step 6: Setup Checklist

### Phase 1: Review Default Accounts
- [ ] Go to `/accounts/setup`
- [ ] Review all default accounts
- [ ] Understand what each account is for
- [ ] Mark setup as complete

### Phase 2: Create Additional Accounts
- [ ] Create `1210 - Inventory Asset - Medications`
- [ ] Create `1220 - Inventory Asset - Medical Supplies`
- [ ] Create `4300 - Insurance Reimbursements`
- [ ] Create `5300 - Medical Supplies Expense`

### Phase 3: Link Products to Accounts
- [ ] For each medication product:
  - [ ] Set Sales Account → `4000 - Sales Revenue`
  - [ ] Set Purchase Account → `5100 - Purchase Expenses`
  - [ ] Set Inventory Account → `1210 - Inventory Asset - Medications`
- [ ] For each supply product:
  - [ ] Set Sales Account → `4000 - Sales Revenue`
  - [ ] Set Purchase Account → `5100 - Purchase Expenses`
  - [ ] Set Inventory Account → `1220 - Inventory Asset - Medical Supplies`

### Phase 4: Test the Workflow
- [ ] Create a Purchase Order
- [ ] Receive the inventory (verify Inventory Asset increases)
- [ ] Create a Bill (verify Accounts Payable increases)
- [ ] Make a Payment (verify Cash decreases, A/P decreases)

---

## 🎓 Key Concepts Explained

### 1. **Double-Entry Bookkeeping**
Every transaction affects **at least two accounts**:
- When you receive inventory: Asset increases, Liability increases
- When you pay: Asset decreases, Liability decreases
- When you sell: Asset decreases, Revenue increases, Expense increases

### 2. **Account Types and Their Behavior**
- **Assets**: Increase with debits, decrease with credits
- **Liabilities**: Increase with credits, decrease with debits
- **Revenue**: Increase with credits (income)
- **Expenses**: Increase with debits (costs)

### 3. **Why Three Accounts Per Product?**
- **Sales Account**: Where revenue goes when sold
- **Purchase Account**: Where costs go when purchased
- **Inventory Account**: Where stock value is tracked

This separation allows you to:
- Track profitability (Revenue vs COGS)
- Monitor inventory value
- Generate accurate financial reports

---

## 📊 Real-World Example: Complete Transaction Flow

### Transaction: Purchase 100 boxes of Aspirin, Receive, Bill, and Pay

**Initial State:**
- Cash: $10,000
- Inventory Asset: $5,000
- Accounts Payable: $0

**After Purchase Order:**
- No change (just a commitment)

**After Receive:**
- Inventory Asset: $5,500 (+$500)
- Accounts Payable: $500 (+$500)
- Cash: $10,000 (unchanged)

**After Bill:**
- Purchase Expenses: $500 (+$500)
- Accounts Payable: $500 (already recorded)
- Cash: $10,000 (unchanged)

**After Payment:**
- Cash: $9,500 (-$500)
- Accounts Payable: $0 (-$500)
- Inventory Asset: $5,500 (unchanged)
- Purchase Expenses: $500 (unchanged)

**Final State:**
- You have $500 worth of inventory
- You've spent $500 (recorded as expense)
- You have $9,500 in cash
- You owe nothing

---

## 🚀 Ready to Set Up?

Let's walk through this together! Here's what we'll do:

1. **Review** the default accounts in your system
2. **Create** the additional accounts needed for your medical facility
3. **Link** accounts to products
4. **Test** the workflow with a sample transaction

**Next Steps:**
1. Go to `/accounts/setup` to see your current accounts
2. Go to `/accounts/new` to create additional accounts
3. When creating products, assign the appropriate accounts
4. Test with a purchase order → receive → bill → payment flow

---

## 💡 Pro Tips

1. **Start Simple**: Use default accounts first, add specific ones as needed
2. **Be Consistent**: Use the same account structure across similar products
3. **Review Regularly**: Check your accounts monthly to ensure accuracy
4. **Document**: Keep notes on why you chose specific accounts
5. **Test First**: Try with small transactions before going live

---

Ready to set up your medical facility? Let's do it! 🏥



