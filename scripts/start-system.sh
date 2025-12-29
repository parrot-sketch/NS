#!/bin/bash

# Simple script to start the system
# Usage: ./start-system.sh

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PROJECT_ROOT/backend"

echo "🏥 Starting Healthcare Management System..."
echo ""

cd "$BACKEND_DIR"

# Check if docker-compose.yml exists
if [ ! -f docker-compose.yml ]; then
    echo "❌ Error: docker-compose.yml not found in $BACKEND_DIR"
    exit 1
fi

# Start the system
echo "Starting Docker containers..."
docker-compose up -d

echo ""
echo "✅ System is starting up!"
echo ""
echo "Please wait 1-2 minutes for all services to be ready."
echo ""
echo "Access the system at: http://localhost:3000"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop: docker-compose down"

