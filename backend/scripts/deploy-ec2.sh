#!/bin/bash

# AWS EC2 Deployment Script for Medical Inventory System
# This script automates the deployment process on an EC2 instance

set -e

echo "🚀 Medical Inventory System - EC2 Deployment Script"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root or with sudo
if [ "$EUID" -eq 0 ]; then 
   echo -e "${RED}Please do not run as root. Use a regular user with sudo privileges.${NC}"
   exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Docker not found. Installing Docker...${NC}"
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    echo -e "${GREEN}Docker installed. Please log out and log back in, then run this script again.${NC}"
    exit 0
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${YELLOW}Docker Compose not found. Installing Docker Compose...${NC}"
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
fi

# Navigate to backend directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")"
cd "$BACKEND_DIR"

echo -e "${GREEN}Current directory: $(pwd)${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}Creating .env file from template...${NC}"
    
    # Generate secure random passwords
    DB_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
    REDIS_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
    JWT_SECRET=$(openssl rand -base64 64 | tr -d "=+/" | cut -c1-50)
    JWT_REFRESH_SECRET=$(openssl rand -base64 64 | tr -d "=+/" | cut -c1-50)
    
    cat > .env << EOF
# Environment
NODE_ENV=production

# Database
POSTGRES_USER=medical_user
POSTGRES_PASSWORD=${DB_PASSWORD}
POSTGRES_DB=medical_inventory
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379
REDIS_PASSWORD=${REDIS_PASSWORD}

# Backend
PORT=3001
API_PREFIX=api
CORS_ORIGINS=https://yourdomain.com,http://yourdomain.com

# JWT Secrets
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
JWT_REFRESH_EXPIRES_IN=7d

# Frontend
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api
FRONTEND_PORT=3000

# Other
MFA_ISSUER=Medical Inventory System
LOG_LEVEL=info
THROTTLE_TTL=60
THROTTLE_LIMIT=100
EOF
    
    echo -e "${GREEN}.env file created.${NC}"
    echo -e "${YELLOW}⚠️  IMPORTANT: Update CORS_ORIGINS and NEXT_PUBLIC_API_BASE_URL with your actual domain!${NC}"
    echo ""
    read -p "Press Enter to continue after updating .env file, or Ctrl+C to exit..."
fi

# Check if domain is configured
if grep -q "yourdomain.com" .env; then
    echo -e "${YELLOW}⚠️  Warning: Default domain (yourdomain.com) detected in .env${NC}"
    echo -e "${YELLOW}Please update CORS_ORIGINS and NEXT_PUBLIC_API_BASE_URL with your actual domain.${NC}"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Pull latest images or build
echo -e "${GREEN}Building/updating Docker images...${NC}"
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Stop existing containers
echo -e "${GREEN}Stopping existing containers...${NC}"
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down

# Start services
echo -e "${GREEN}Starting services...${NC}"
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Wait for services to be healthy
echo -e "${GREEN}Waiting for services to start...${NC}"
sleep 10

# Check service health
echo -e "${GREEN}Checking service health...${NC}"

# Check PostgreSQL
if docker-compose exec -T postgres pg_isready -U medical_user > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PostgreSQL is healthy${NC}"
else
    echo -e "${RED}✗ PostgreSQL health check failed${NC}"
fi

# Check Redis
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Redis is healthy${NC}"
else
    echo -e "${RED}✗ Redis health check failed${NC}"
fi

# Check Backend
sleep 5
if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend is healthy${NC}"
else
    echo -e "${YELLOW}⚠ Backend health check failed (may still be starting)${NC}"
fi

# Check Frontend
sleep 5
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Frontend is healthy${NC}"
else
    echo -e "${YELLOW}⚠ Frontend health check failed (may still be starting)${NC}"
fi

# Show running containers
echo ""
echo -e "${GREEN}Deployment complete!${NC}"
echo ""
echo "Running containers:"
docker-compose -f docker-compose.yml -f docker-compose.prod.yml ps

echo ""
echo -e "${GREEN}Service URLs:${NC}"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:3001/api"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Configure Nginx reverse proxy (see AWS_DEPLOYMENT_GUIDE.md)"
echo "  2. Set up SSL certificate with Certbot"
echo "  3. Update DNS records to point to this server"
echo ""
echo "View logs: docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f"
echo "Stop services: docker-compose -f docker-compose.yml -f docker-compose.prod.yml down"



