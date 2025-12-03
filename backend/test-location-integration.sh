#!/bin/bash

# Test script for Location Configuration Integration
# This script tests the integration between Location service and Configuration services

BASE_URL="${API_BASE_URL:-http://localhost:3001/api}"
AUTH_TOKEN="${AUTH_TOKEN:-}"

echo "🧪 Testing Location Configuration Integration"
echo "=============================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Function to make API calls
api_call() {
    local method=$1
    local endpoint=$2
    local data=$3
    
    if [ -z "$AUTH_TOKEN" ]; then
        curl -s -X "$method" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "${BASE_URL}${endpoint}"
    else
        curl -s -X "$method" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer ${AUTH_TOKEN}" \
            -d "$data" \
            "${BASE_URL}${endpoint}"
    fi
}

# Test 1: Get all location templates
echo "📋 Test 1: Get all location templates"
TEMPLATES=$(api_call "GET" "/location-templates" "")
if echo "$TEMPLATES" | grep -q "template-warehouse-standard\|Standard Warehouse"; then
    echo -e "${GREEN}✅ PASS: Templates retrieved${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${RED}❌ FAIL: Could not retrieve templates${NC}"
    echo "Response: $TEMPLATES"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi
echo ""

# Test 2: Get templates by location type
echo "📋 Test 2: Get templates by location type (WAREHOUSE)"
WAREHOUSE_TEMPLATES=$(api_call "GET" "/location-templates/type/WAREHOUSE" "")
if echo "$WAREHOUSE_TEMPLATES" | grep -q "WAREHOUSE\|Standard Warehouse"; then
    echo -e "${GREEN}✅ PASS: Warehouse templates retrieved${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${YELLOW}⚠️  WARN: Warehouse templates test (may need auth)${NC}"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi
echo ""

# Test 3: Create location group
echo "📋 Test 3: Create location group"
GROUP_DATA='{
    "name": "Test Facility",
    "code": "TEST-FACILITY",
    "type": "FACILITY",
    "description": "Test facility for integration testing"
}'
GROUP_RESPONSE=$(api_call "POST" "/location-groups" "$GROUP_DATA")
GROUP_ID=$(echo "$GROUP_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
if [ -n "$GROUP_ID" ]; then
    echo -e "${GREEN}✅ PASS: Location group created (ID: ${GROUP_ID})${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${YELLOW}⚠️  WARN: Group creation (may need auth or already exists)${NC}"
    echo "Response: $GROUP_RESPONSE"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi
echo ""

# Test 4: Create location from template
echo "📋 Test 4: Create location from template"
TEMPLATE_ID="template-warehouse-standard"
LOCATION_DATA='{
    "name": "Test Warehouse",
    "code": "TEST-WH-001",
    "groupId": "'"${GROUP_ID:-}"'",
    "autoCreateConfiguration": true
}'
LOCATION_RESPONSE=$(api_call "POST" "/locations/from-template/${TEMPLATE_ID}" "$LOCATION_DATA")
LOCATION_ID=$(echo "$LOCATION_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
if [ -n "$LOCATION_ID" ]; then
    echo -e "${GREEN}✅ PASS: Location created from template (ID: ${LOCATION_ID})${NC}"
    TESTS_PASSED=$((TESTS_PASSED + 1))
else
    echo -e "${YELLOW}⚠️  WARN: Location creation (may need auth)${NC}"
    echo "Response: $LOCATION_RESPONSE"
    TESTS_FAILED=$((TESTS_FAILED + 1))
fi
echo ""

# Test 5: Get location and verify configuration
if [ -n "$LOCATION_ID" ]; then
    echo "📋 Test 5: Verify location has configuration"
    LOCATION_DETAILS=$(api_call "GET" "/locations/${LOCATION_ID}" "")
    if echo "$LOCATION_DETAILS" | grep -q '"hasConfiguration":true\|"templateId"'; then
        echo -e "${GREEN}✅ PASS: Location has configuration and template reference${NC}"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo -e "${YELLOW}⚠️  WARN: Configuration check${NC}"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
    echo ""
fi

# Test 6: Get location configuration
if [ -n "$LOCATION_ID" ]; then
    echo "📋 Test 6: Get location configuration"
    CONFIG=$(api_call "GET" "/location-configurations/location/${LOCATION_ID}" "")
    if echo "$CONFIG" | grep -q '"locationId"\|"allowNegativeStock"'; then
        echo -e "${GREEN}✅ PASS: Configuration retrieved${NC}"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        echo -e "${YELLOW}⚠️  WARN: Configuration retrieval${NC}"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
    echo ""
fi

# Summary
echo "=============================================="
echo "📊 Test Summary"
echo "=============================================="
echo -e "${GREEN}✅ Passed: ${TESTS_PASSED}${NC}"
echo -e "${RED}❌ Failed: ${TESTS_FAILED}${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    exit 0
else
    echo -e "${YELLOW}⚠️  Some tests failed or require authentication${NC}"
    echo "Note: Some tests may require authentication token"
    echo "Set AUTH_TOKEN environment variable to test authenticated endpoints"
    exit 1
fi







