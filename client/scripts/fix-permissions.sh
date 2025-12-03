#!/bin/bash
# Fix permissions for .next directory created by Docker

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLIENT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "Fixing permissions for .next directory..."
echo "This requires sudo privileges."

if [ -d "$CLIENT_DIR/.next" ]; then
    echo "Found .next directory, fixing ownership..."
    sudo chown -R $(id -u):$(id -g) "$CLIENT_DIR/.next"
    echo "✓ Permissions fixed!"
else
    echo "No .next directory found. It will be created on next build."
fi

echo ""
echo "You can now run: npm run build"

