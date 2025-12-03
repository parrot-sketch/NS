#!/bin/bash
set -e

echo "🧪 Testing Authentication System..."

API_URL="${API_URL:-http://localhost:3001/api}"

echo "Testing health endpoint..."
curl -f "${API_URL}/../health" || {
  echo "❌ Health check failed. Is the server running?"
  exit 1
}

echo ""
echo "✅ Health check passed!"
echo ""
echo "To test authentication endpoints:"
echo "  POST ${API_URL}/auth/login"
echo "  POST ${API_URL}/auth/register"
echo "  POST ${API_URL}/auth/refresh"
echo ""
echo "Example login request:"
echo 'curl -X POST ${API_URL}/auth/login \\'
echo '  -H "Content-Type: application/json" \\'
echo '  -d '"'"'{"email":"admin@example.com","password":"password123"}'"'"



















