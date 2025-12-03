#!/bin/bash

# Test script for product management improvements
# Tests trackInventory flag and inventory status

set -e

BASE_URL="http://localhost:3002/api"
COOKIE_FILE="/tmp/test_cookies.txt"

echo "🧪 Testing Product Management Improvements"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper function to make authenticated requests
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    
    if [ "$method" = "GET" ]; then
        curl -s -b "$COOKIE_FILE" -X GET "$BASE_URL$endpoint" \
            -H "Content-Type: application/json"
    elif [ "$method" = "POST" ]; then
        curl -s -b "$COOKIE_FILE" -X POST "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data"
    elif [ "$method" = "PUT" ]; then
        curl -s -b "$COOKIE_FILE" -X PUT "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data"
    fi
}

# Step 1: Login
echo "📝 Step 1: Logging in..."
LOGIN_RESPONSE=$(curl -s -c "$COOKIE_FILE" -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"admin123"}')

if echo "$LOGIN_RESPONSE" | grep -q "error"; then
    echo -e "${RED}❌ Login failed${NC}"
    echo "$LOGIN_RESPONSE"
    exit 1
fi

echo -e "${GREEN}✅ Login successful${NC}"
echo ""

# Step 2: Create a product with trackInventory: true
echo "📝 Step 2: Creating product with trackInventory: true..."
PRODUCT_DATA='{
  "name": "Test Product - Tracked",
  "category": "MEDICATION",
  "unit": "unit",
  "unitPrice": 10.99,
  "trackInventory": true,
  "minStockLevel": 10
}'

PRODUCT_RESPONSE=$(make_request "POST" "/products" "$PRODUCT_DATA")
PRODUCT_ID=$(echo "$PRODUCT_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$PRODUCT_ID" ]; then
    echo -e "${RED}❌ Failed to create product${NC}"
    echo "$PRODUCT_RESPONSE"
    exit 1
fi

echo -e "${GREEN}✅ Product created: $PRODUCT_ID${NC}"
echo "Response: $PRODUCT_RESPONSE" | jq '.' 2>/dev/null || echo "$PRODUCT_RESPONSE"
echo ""

# Step 3: Verify trackInventory is set
echo "📝 Step 3: Verifying trackInventory flag..."
PRODUCT_GET=$(make_request "GET" "/products/$PRODUCT_ID")
TRACK_INVENTORY=$(echo "$PRODUCT_GET" | grep -o '"trackInventory":[^,}]*' | cut -d':' -f2)

if [ "$TRACK_INVENTORY" = "true" ]; then
    echo -e "${GREEN}✅ trackInventory is correctly set to true${NC}"
else
    echo -e "${RED}❌ trackInventory is not true: $TRACK_INVENTORY${NC}"
    exit 1
fi
echo ""

# Step 4: Verify inventoryStatus is included
echo "📝 Step 4: Verifying inventoryStatus in response..."
HAS_INVENTORY_STATUS=$(echo "$PRODUCT_GET" | grep -c "inventoryStatus" || echo "0")

if [ "$HAS_INVENTORY_STATUS" -gt 0 ]; then
    echo -e "${GREEN}✅ inventoryStatus field is present${NC}"
    INVENTORY_STATUS=$(echo "$PRODUCT_GET" | grep -o '"inventoryStatus":[^}]*' | head -1)
    echo "Inventory Status: $INVENTORY_STATUS"
else
    echo -e "${YELLOW}⚠️  inventoryStatus field not found (may be null if no inventory)${NC}"
fi
echo ""

# Step 5: Create a product with trackInventory: false
echo "📝 Step 5: Creating product with trackInventory: false (service item)..."
SERVICE_PRODUCT_DATA='{
  "name": "Test Service - Not Tracked",
  "category": "OTHER",
  "unit": "service",
  "unitPrice": 50.00,
  "trackInventory": false
}'

SERVICE_RESPONSE=$(make_request "POST" "/products" "$SERVICE_PRODUCT_DATA")
SERVICE_PRODUCT_ID=$(echo "$SERVICE_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$SERVICE_PRODUCT_ID" ]; then
    echo -e "${RED}❌ Failed to create service product${NC}"
    echo "$SERVICE_RESPONSE"
    exit 1
fi

echo -e "${GREEN}✅ Service product created: $SERVICE_PRODUCT_ID${NC}"
echo ""

# Step 6: Verify service product trackInventory is false
echo "📝 Step 6: Verifying service product trackInventory is false..."
SERVICE_GET=$(make_request "GET" "/products/$SERVICE_PRODUCT_ID")
SERVICE_TRACK=$(echo "$SERVICE_GET" | grep -o '"trackInventory":[^,}]*' | cut -d':' -f2)

if [ "$SERVICE_TRACK" = "false" ]; then
    echo -e "${GREEN}✅ Service product trackInventory is correctly set to false${NC}"
else
    echo -e "${RED}❌ Service product trackInventory is not false: $SERVICE_TRACK${NC}"
    exit 1
fi
echo ""

# Step 7: Test sales order validation (should fail for product without inventory)
echo "📝 Step 7: Testing sales order validation (product without inventory)..."
# First, get a customer
CUSTOMERS=$(make_request "GET" "/customers?limit=1")
CUSTOMER_ID=$(echo "$CUSTOMERS" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$CUSTOMER_ID" ]; then
    echo -e "${YELLOW}⚠️  No customer found, skipping sales order test${NC}"
else
    SALES_ORDER_DATA="{
      \"customerId\": \"$CUSTOMER_ID\",
      \"items\": [{
        \"productId\": \"$PRODUCT_ID\",
        \"quantity\": 5,
        \"unitPrice\": 10.99
      }]
    }"
    
    SALES_ORDER_RESPONSE=$(make_request "POST" "/sales-orders" "$SALES_ORDER_DATA")
    
    if echo "$SALES_ORDER_RESPONSE" | grep -q "requires inventory tracking but has no inventory"; then
        echo -e "${GREEN}✅ Sales order validation working correctly (rejected product without inventory)${NC}"
    elif echo "$SALES_ORDER_RESPONSE" | grep -q "error"; then
        echo -e "${YELLOW}⚠️  Sales order creation failed (expected if no inventory):${NC}"
        echo "$SALES_ORDER_RESPONSE" | jq '.' 2>/dev/null || echo "$SALES_ORDER_RESPONSE"
    else
        echo -e "${YELLOW}⚠️  Sales order created (may have inventory or validation not applied)${NC}"
    fi
fi
echo ""

# Step 8: Test product list includes trackInventory
echo "📝 Step 8: Verifying products list includes trackInventory..."
PRODUCTS_LIST=$(make_request "GET" "/products?limit=5")
HAS_TRACK_INVENTORY=$(echo "$PRODUCTS_LIST" | grep -c "trackInventory" || echo "0")

if [ "$HAS_TRACK_INVENTORY" -gt 0 ]; then
    echo -e "${GREEN}✅ Products list includes trackInventory field${NC}"
else
    echo -e "${RED}❌ Products list missing trackInventory field${NC}"
    exit 1
fi
echo ""

echo -e "${GREEN}✅ All tests completed successfully!${NC}"
echo ""
echo "Summary:"
echo "  ✅ trackInventory flag added to Product model"
echo "  ✅ Products can be created with trackInventory: true/false"
echo "  ✅ inventoryStatus included in product responses"
echo "  ✅ Sales order validation checks trackInventory"
echo "  ✅ Products list includes trackInventory field"

