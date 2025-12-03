# 📦 Sales Order: Complete Explanation

## What is a Sales Order?

A **Sales Order** is a document that records a customer's request to purchase products from your business. It's the first step in the sales process, before invoicing and delivery.

**Think of it as:**
- A **quote** that the customer has accepted
- A **commitment** to sell specific products to a customer
- A **tracking document** for order fulfillment
- The **source** for creating invoices and dispatches

---

## 🏗️ Sales Order Structure

### **Core Components:**

```
Sales Order
├─ Customer (WHO is buying)
├─ Order Details (WHEN, payment terms, delivery method)
├─ Items (WHAT products, quantities, prices)
├─ Financials (subtotal, discount, shipping, total)
└─ Status (DRAFT → PENDING → CONFIRMED → SHIPPED → DELIVERED)
```

---

## 👥 Customer Relationship

### **How Sales Orders Relate to Customers:**

**1. Required Relationship:**
- Every sales order **MUST** have a `customerId`
- Customer must exist in the system
- Customer information is linked to the order

**2. Customer Data in Sales Order:**
```typescript
SalesOrder {
  customerId: string;        // Required - links to Customer
  customer: Customer {        // Full customer details
    id: string;
    displayName: string;
    companyName?: string;
    email?: string;
    // ... other customer fields
  }
}
```

**3. What Customer Information is Used:**
- **Customer ID**: Links order to customer record
- **Customer Name**: Displayed on order
- **Customer Address**: Used for delivery (from CustomerAddress)
- **Payment Terms**: Can come from customer defaults
- **Contact Info**: For communication about the order

---

## 📋 Sales Order Workflow

### **Complete Flow:**

```
1. Create Customer ✅
   ↓
2. Create Sales Order (with customerId)
   - Status: DRAFT
   - Customer is linked
   - Items are added
   ↓
3. Confirm Sales Order
   - Status: CONFIRMED
   - Order is committed
   ↓
4. Create Invoice (from Sales Order)
   - Links to Sales Order
   - Links to Customer
   - Bills the customer
   ↓
5. Create Dispatch (from Sales Order)
   - Links to Sales Order
   - Links to Customer (via Sales Order)
   - Fulfills the order
   - Updates inventory
   ↓
6. Ship Dispatch
   - Status: SHIPPED
   - Inventory decremented
   ↓
7. Deliver Dispatch
   - Status: DELIVERED
   - Order complete
```

---

## 🔗 Current Implementation

### **Sales Order Model:**

```typescript
model SalesOrder {
  id: string;
  orderNumber: string;        // Auto-generated (e.g., "SO-20241117-0001")
  customerId: string;         // ✅ REQUIRED - Links to Customer
  status: SalesOrderStatus;   // DRAFT, PENDING, CONFIRMED, etc.
  orderDate: DateTime;
  expectedShipmentDate?: DateTime;
  
  // Financials
  subtotal: Decimal;
  discount?: Decimal;
  shippingCharges?: Decimal;
  totalAmount: Decimal;
  
  // Relations
  customer: Customer;          // ✅ Required relation
  items: SalesOrderItem[];    // Products ordered
  invoices: Invoice[];        // Invoices created from this order
  dispatches: Dispatch[];     // Dispatches created from this order
}
```

### **Customer Requirement:**

**Current State:**
- ✅ `customerId` is **REQUIRED** (not optional)
- ✅ Customer must exist before creating sales order
- ✅ Sales order validates customer exists
- ✅ Customer information is included in order responses

**Code:**
```typescript
// DTO
customerId!: string; // Required

// Service
const customer = await this.prisma.customer.findUnique({
  where: { id: dto.customerId },
});
if (!customer) {
  throw new NotFoundException(`Customer not found`);
}
```

---

## 📊 Sales Order Status Flow

### **Status Progression:**

```
DRAFT
  ↓ (Save order, not yet committed)
PENDING
  ↓ (Order submitted, awaiting confirmation)
CONFIRMED
  ↓ (Order confirmed, ready to fulfill)
IN_PROGRESS
  ↓ (Order being processed/fulfilled)
SHIPPED
  ↓ (Items shipped to customer)
DELIVERED
  ↓ (Order delivered, complete)
CANCELLED
  (Order cancelled at any stage)
```

---

## 🔄 How Sales Orders Connect to Other Modules

### **1. Sales Order → Invoice**

**Relationship:**
- Sales Order can have multiple Invoices (partial invoicing)
- Invoice references Sales Order (`salesOrderId`)
- Invoice also references Customer (directly)

**Use Case:**
- Create invoice from sales order
- Bill customer for ordered items
- Track payment against invoice

### **2. Sales Order → Dispatch**

**Relationship:**
- Sales Order can have one Dispatch (typically)
- Dispatch references Sales Order (`salesOrderId`)
- Dispatch fulfills the order

**Use Case:**
- Create dispatch from sales order
- Ship items to customer
- Update inventory (decrement stock)

### **3. Sales Order → Customer**

**Relationship:**
- Sales Order belongs to one Customer
- Customer can have many Sales Orders
- Customer information is embedded in order

**Use Case:**
- Track all orders for a customer
- Customer order history
- Customer sales reports

---

## 💡 Key Points

### **1. Customer is Required**
- ❌ Cannot create sales order without customer
- ✅ Customer must exist first
- ✅ Customer ID is mandatory

### **2. Sales Order is a Commitment**
- Not yet invoiced (that's separate)
- Not yet shipped (that's dispatch)
- Just a record of what customer wants to buy

### **3. Sales Order Enables:**
- **Invoicing**: Create invoice from order
- **Fulfillment**: Create dispatch from order
- **Tracking**: Track order status
- **Reporting**: Sales reports by customer

### **4. Current Limitations:**
- ❌ Sales orders don't check inventory availability (should they?)
- ❌ Sales orders don't reserve stock (should they?)
- ❌ Sales orders don't specify location (should they?)
- ⚠️ Location fulfillment not yet implemented

---

## 🎯 Sales Order vs Invoice vs Dispatch

| Document | Purpose | When Created | Customer Relationship |
|----------|---------|--------------|----------------------|
| **Sales Order** | Record customer's purchase request | When customer wants to buy | Required - links to customer |
| **Invoice** | Bill customer for products | After order confirmed | Required - can link to order |
| **Dispatch** | Ship items to customer | When fulfilling order | Via Sales Order (indirect) |

---

## 📝 Example Workflow

### **Scenario: Customer Places Order**

1. **Customer Exists:**
   ```
   Customer: "ABC Hospital"
   - ID: customer-123
   - Display Name: "ABC Hospital"
   - Email: "orders@abchospital.com"
   ```

2. **Create Sales Order:**
   ```json
   {
     "customerId": "customer-123",  // ✅ Required
     "items": [
       {
         "productId": "product-456",
         "quantity": 100,
         "unitPrice": 9.99
       }
     ],
     "paymentTerms": "Net 30",
     "expectedShipmentDate": "2024-12-01"
   }
   ```

3. **Result:**
   - Sales Order created with status DRAFT
   - Linked to Customer "ABC Hospital"
   - Items recorded
   - Total calculated

4. **Next Steps:**
   - Confirm order → Status: CONFIRMED
   - Create Invoice → Bill customer
   - Create Dispatch → Ship items
   - Update inventory → Stock decremented

---

## 🔍 Current Implementation Details

### **Customer Validation:**
```typescript
// Sales Order Service
async create(dto: CreateSalesOrderDto) {
  // Validate customer exists
  const customer = await this.prisma.customer.findUnique({
    where: { id: dto.customerId },
  });
  if (!customer) {
    throw new NotFoundException(`Customer not found`);
  }
  
  // Create order with customer link
  const salesOrder = await this.prisma.salesOrder.create({
    data: {
      customerId: dto.customerId, // Required
      // ... other fields
    },
  });
}
```

### **Customer Information in Response:**
```typescript
// Sales Order Response includes customer
{
  id: "order-123",
  orderNumber: "SO-20241117-0001",
  customerId: "customer-123",
  customer: {
    id: "customer-123",
    displayName: "ABC Hospital",
    companyName: "ABC Hospital Inc.",
    email: "orders@abchospital.com"
  },
  items: [...],
  totalAmount: 999.00
}
```

---

## ⚠️ Potential Enhancements

### **1. Customer Defaults:**
- Use customer's default payment terms
- Use customer's default shipping address
- Use customer's default currency

### **2. Inventory Integration:**
- Check stock availability when creating order
- Reserve stock when order is confirmed
- Show stock status per location

### **3. Location Support:**
- Specify which location will fulfill the order
- Check stock at that location
- Dispatch from that location

---

## 📊 Summary

### **Sales Order:**
- **Definition**: Customer's purchase request/commitment
- **Customer**: ✅ **REQUIRED** - Must have customerId
- **Purpose**: Track what customer wants to buy
- **Status**: DRAFT → CONFIRMED → SHIPPED → DELIVERED
- **Connections**: Links to Invoice, Dispatch, Customer

### **Customer Relationship:**
- **Required**: Yes, customerId is mandatory
- **Validation**: Customer must exist
- **Information**: Customer details included in order
- **History**: All orders linked to customer for reporting

### **Workflow:**
```
Customer → Sales Order → Invoice → Payment
                ↓
            Dispatch → Shipment → Delivery
```

**The sales order is the central document that connects customers to your inventory and financial systems!** 🎯







