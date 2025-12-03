# 📊 Minimum Accounts Required for Medical Inventory System

## Current System Scope (Based on Sidebar)

### ✅ **Implemented Features:**
1. **Items/Products** - Product management
2. **Purchases Module:**
   - Vendors
   - Purchase Orders
   - Purchase Receives
   - Bills
   - Payments Made
   - (Vendor Credits - planned)
   - (Expenses - planned)

### 🔜 **Planned Features (In Sidebar):**
3. **Sales Module:**
   - Customers
   - Sales Orders
   - Invoices
   - Sales Receipts
   - Payments Received
   - Sales Returns
   - Credit Notes

4. **Inventory Module:**
   - Inventory Adjustments
   - Packages
   - Shipments

5. **Reports** - Financial and inventory reports

---

## 🎯 Account Requirements Analysis

### **MINIMUM ESSENTIAL ACCOUNTS (6 Accounts)**

These are **absolutely required** for the system to function:

#### 1. **Inventory Asset** (1200)
- **Purpose**: Track the current value of all inventory
- **Used by**: All products (inventoryAccountId)
- **When it changes**: 
  - Increases when Purchase Receive is created
  - Decreases when inventory is sold (future)
  - Changes with Inventory Adjustments
- **Status**: ✅ Already seeded

#### 2. **Accounts Payable** (2000)
- **Purpose**: Track money owed to vendors
- **Used by**: Bills and Payments Made
- **When it changes**:
  - Increases when Bill is created
  - Decreases when Payment is made
- **Status**: ✅ Already seeded

#### 3. **Cash** (1400)
- **Purpose**: Track cash and bank balances
- **Used by**: Payments Made, Payments Received (future)
- **When it changes**:
  - Decreases when Payment is made
  - Increases when Payment is received (future)
- **Status**: ✅ Already seeded

#### 4. **Sales Revenue** (4000)
- **Purpose**: Track revenue from selling products
- **Used by**: All products (salesAccountId)
- **When it changes**:
  - Increases when products are sold (future - Sales Orders/Invoices)
- **Status**: ✅ Already seeded

#### 5. **Cost of Goods Sold (COGS)** (5000)
- **Purpose**: Track the cost of inventory items sold
- **Used by**: Products when sold (future)
- **When it changes**:
  - Increases when inventory is sold (future)
  - Represents the cost basis of sold items
- **Status**: ✅ Already seeded

#### 6. **Purchase Expenses** (5100)
- **Purpose**: Track the cost of purchasing inventory
- **Used by**: All products (purchaseAccountId)
- **When it changes**:
  - Increases when Bill is created
  - Records the expense of acquiring inventory
- **Status**: ✅ Already seeded

---

### **RECOMMENDED ACCOUNTS (5 Additional = 11 Total)**

These provide **better tracking and organization**:

#### 7. **Accounts Receivable** (1300)
- **Purpose**: Track money owed by customers
- **Used by**: Sales Orders, Invoices (future)
- **When it changes**:
  - Increases when Invoice is created (future)
  - Decreases when Payment is received (future)
- **Why needed**: If you sell on credit (common in medical facilities)
- **Status**: ✅ Already seeded

#### 8. **Inventory Asset - Medications** (1210)
- **Purpose**: Separate tracking for medication inventory
- **Used by**: Medication products
- **Why needed**: Better organization, separate reporting for medications vs supplies
- **Status**: ❌ Needs to be created

#### 9. **Inventory Asset - Medical Supplies** (1220)
- **Purpose**: Separate tracking for medical supplies inventory
- **Used by**: Supply products (bandages, gloves, etc.)
- **Why needed**: Better organization and reporting
- **Status**: ❌ Needs to be created

#### 10. **Insurance Reimbursements** (4300)
- **Purpose**: Track revenue from insurance companies
- **Used by**: Medical facility-specific revenue tracking
- **Why needed**: Medical facilities often receive payments from insurance separately
- **Status**: ❌ Needs to be created

#### 11. **Operating Expenses** (5200)
- **Purpose**: Track general business expenses
- **Used by**: Non-inventory expenses (rent, utilities, salaries)
- **Why needed**: Separates inventory costs from operational costs
- **Status**: ✅ Already seeded

---

### **OPTIONAL ACCOUNTS (For Advanced Features)**

These are **nice to have** but not essential:

#### 12. **Service Revenue** (4100)
- **Purpose**: Track revenue from medical services (not product sales)
- **Used by**: Service-based transactions
- **Status**: ✅ Already seeded

#### 13. **Medical Supplies Expense** (5300)
- **Purpose**: Track cost of supplies used internally (not sold)
- **Used by**: Internal use items
- **Status**: ❌ Needs to be created

#### 14. **Other Income** (4200)
- **Purpose**: Other revenue sources
- **Status**: ✅ Already seeded

---

## 📋 Summary: Account Count

### **Minimum Setup (Basic Functionality)**
- **6 Accounts** - All already seeded ✅
- **Can start using immediately** for Purchase workflow

### **Recommended Setup (Better Organization)**
- **11 Accounts** - 6 seeded + 5 to create
- **3 Additional Accounts to Create:**
  1. `1210 - Inventory Asset - Medications`
  2. `1220 - Inventory Asset - Medical Supplies`
  3. `4300 - Insurance Reimbursements`

### **Full Setup (Advanced Features)**
- **14 Accounts** - 11 recommended + 3 optional
- **1 Additional Account to Create:**
  1. `5300 - Medical Supplies Expense`

---

## 🎯 Recommended Account Setup for Medical Facility

### **Phase 1: Start with Defaults (6 Accounts)**
✅ Use the 6 essential accounts that are already seeded:
- 1200 - Inventory Asset
- 2000 - Accounts Payable
- 1400 - Cash
- 4000 - Sales Revenue
- 5000 - Cost of Goods Sold
- 5100 - Purchase Expenses

**This allows you to:**
- Create products
- Create purchase orders
- Receive inventory
- Create bills
- Make payments

### **Phase 2: Add Medical-Specific Accounts (3 Accounts)**
Create these for better organization:
1. `1210 - Inventory Asset - Medications` (Type: ASSET, Parent: 1200)
2. `1220 - Inventory Asset - Medical Supplies` (Type: ASSET, Parent: 1200)
3. `4300 - Insurance Reimbursements` (Type: REVENUE)

**This provides:**
- Better inventory categorization
- Medical facility-specific revenue tracking
- More detailed reporting

### **Phase 3: Add Optional Accounts (1 Account)**
If needed for internal use tracking:
1. `5300 - Medical Supplies Expense` (Type: EXPENSE)

---

## ✅ Quick Setup Checklist

### **Immediate Use (No Setup Required)**
- [x] 6 essential accounts already exist
- [x] Can start using Purchase workflow immediately
- [x] Can create products and link to default accounts

### **Recommended Setup (Create 3 Accounts)**
- [ ] Create `1210 - Inventory Asset - Medications`
- [ ] Create `1220 - Inventory Asset - Medical Supplies`
- [ ] Create `4300 - Insurance Reimbursements`
- [ ] Link medication products to 1210
- [ ] Link supply products to 1220

### **Optional Setup (Create 1 Account)**
- [ ] Create `5300 - Medical Supplies Expense` (if tracking internal use)

---

## 💡 Key Insights

1. **Minimum to Start**: Only **6 accounts** are needed (all already exist)
2. **Recommended for Medical**: **11 accounts** total (create 3 more)
3. **All Essential Accounts Are Seeded**: You can start using the system immediately
4. **Medical-Specific Accounts**: Only 3-4 additional accounts needed for medical facility optimization
5. **Account Linking**: Each product needs 3 accounts (Sales, Purchase, Inventory)

---

## 🚀 Action Plan

### **For Immediate Use:**
1. ✅ Review default accounts at `/accounts/setup`
2. ✅ Start creating products (link to default accounts)
3. ✅ Begin Purchase workflow (Orders → Receives → Bills → Payments)

### **For Better Organization:**
1. Create 3 medical-specific accounts
2. Update products to use specialized inventory accounts
3. Set up account hierarchy (parent accounts)

### **For Full Medical Facility Setup:**
1. Create all recommended accounts
2. Link products appropriately
3. Test complete workflow
4. Review financial reports

---

## 📊 Account Usage Matrix

| Account | Purchase Receive | Bill | Payment | Sales (Future) | Inventory Adjust |
|---------|----------------|------|---------|----------------|------------------|
| 1200 Inventory Asset | ✅ Increases | - | - | ✅ Decreases | ✅ Changes |
| 2000 Accounts Payable | - | ✅ Increases | ✅ Decreases | - | - |
| 1400 Cash | - | - | ✅ Decreases | ✅ Increases | - |
| 4000 Sales Revenue | - | - | - | ✅ Increases | - |
| 5000 COGS | - | - | - | ✅ Increases | - |
| 5100 Purchase Expenses | - | ✅ Increases | - | - | - |

---

**Conclusion**: A medical facility needs a **minimum of 6 accounts** (all already seeded) to start, and **11 accounts total** (create 3 more) for optimal organization and medical facility-specific tracking.



