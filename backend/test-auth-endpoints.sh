#!/bin/bash

# Test Authentication Endpoints
API_URL="http://localhost:3002/api"

echo "🧪 Testing Authentication Endpoints"
echo "===================================="
echo ""

# Test 1: Login
echo "1️⃣ Testing Login (Admin User)..."
LOGIN_RESPONSE=$(curl -s -X POST "${API_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@medical.com",
    "password": "TestPassword123!"
  }')

if echo "$LOGIN_RESPONSE" | grep -q "accessToken"; then
  echo "✅ Login successful!"
  echo "$LOGIN_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$LOGIN_RESPONSE"
  
  # Extract tokens
  ACCESS_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
  REFRESH_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"refreshToken":"[^"]*' | cut -d'"' -f4)
  
  echo ""
  echo "2️⃣ Testing Get Current User..."
  ME_RESPONSE=$(curl -s -X GET "${API_URL}/auth/me" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${ACCESS_TOKEN}")
  
  if echo "$ME_RESPONSE" | grep -q "email"; then
    echo "✅ Get current user successful!"
    echo "$ME_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$ME_RESPONSE"
  else
    echo "❌ Get current user failed"
    echo "$ME_RESPONSE"
  fi
  
  echo ""
  echo "3️⃣ Testing Refresh Token..."
  REFRESH_RESPONSE=$(curl -s -X POST "${API_URL}/auth/refresh" \
    -H "Content-Type: application/json" \
    -d "{\"refreshToken\": \"${REFRESH_TOKEN}\"}")
  
  if echo "$REFRESH_RESPONSE" | grep -q "accessToken"; then
    echo "✅ Refresh token successful!"
    echo "$REFRESH_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$REFRESH_RESPONSE"
  else
    echo "❌ Refresh token failed"
    echo "$REFRESH_RESPONSE"
  fi
  
else
  echo "❌ Login failed"
  echo "$LOGIN_RESPONSE"
fi

echo ""
echo "===================================="
echo "✅ Authentication testing complete!"



















