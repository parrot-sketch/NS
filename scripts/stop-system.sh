#!/bin/bash

# Simple script to stop the system
# Usage: ./stop-system.sh

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PROJECT_ROOT/backend"

echo "🛑 Stopping Healthcare Management System..."
echo ""

cd "$BACKEND_DIR"

# Stop the system
docker-compose down

echo ""
echo "✅ System stopped successfully!"

