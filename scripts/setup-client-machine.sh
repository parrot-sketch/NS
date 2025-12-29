#!/bin/bash

# Client Machine Setup Script
# This script helps set up the Healthcare Management System on a client's machine

set -e

echo "🏥 Healthcare Management System - Client Setup"
echo "=============================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Docker is installed
echo "Checking Docker installation..."
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    echo ""
    echo "Please install Docker Desktop:"
    echo "  - Windows/Mac: https://www.docker.com/products/docker-desktop"
    echo "  - Linux: https://docs.docker.com/engine/install/"
    echo ""
    exit 1
fi

if ! docker ps &> /dev/null; then
    echo -e "${RED}❌ Docker is not running${NC}"
    echo ""
    echo "Please start Docker Desktop and try again."
    exit 1
fi

echo -e "${GREEN}✅ Docker is installed and running${NC}"

# Check if Docker Compose is available
echo "Checking Docker Compose..."
if ! docker compose version &> /dev/null && ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not available${NC}"
    echo ""
    echo "Docker Compose should be included with Docker Desktop."
    echo "If you're on Linux, install it separately."
    exit 1
fi

echo -e "${GREEN}✅ Docker Compose is available${NC}"

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PROJECT_ROOT/backend"

echo ""
echo "Project root: $PROJECT_ROOT"
echo "Backend directory: $BACKEND_DIR"
echo ""

# Check if we're in the right location
if [ ! -f "$BACKEND_DIR/docker-compose.yml" ]; then
    echo -e "${RED}❌ docker-compose.yml not found${NC}"
    echo ""
    echo "Please make sure you've cloned the repository and are running this script from the project root."
    echo "Expected location: $BACKEND_DIR/docker-compose.yml"
    exit 1
fi

# Navigate to backend directory
cd "$BACKEND_DIR"

# Check for .env file
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  No .env file found${NC}"
    echo ""
    echo "Creating .env file with default settings..."
    
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}✅ Created .env from .env.example${NC}"
    else
        echo -e "${YELLOW}⚠️  .env.example not found, using defaults${NC}"
    fi
else
    echo -e "${GREEN}✅ .env file exists${NC}"
fi

echo ""
echo "=============================================="
echo "Starting the system..."
echo "=============================================="
echo ""

# Start the system
echo "Building and starting Docker containers..."
echo "This may take 5-10 minutes on first run..."
echo ""

docker-compose up -d --build

echo ""
echo "=============================================="
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo "=============================================="
echo ""
echo "The system is starting up. Please wait 1-2 minutes for all services to be ready."
echo ""
echo "Access the system at:"
echo -e "  ${GREEN}http://localhost:3000${NC}"
echo ""
echo "Useful commands:"
echo "  View logs:        cd backend && docker-compose logs -f"
echo "  Stop system:      cd backend && docker-compose down"
echo "  Restart system:   cd backend && docker-compose up -d"
echo "  Check status:     cd backend && docker-compose ps"
echo ""
echo "For troubleshooting, check the logs:"
echo "  docker-compose logs backend"
echo "  docker-compose logs frontend"
echo ""

