#!/bin/bash
set -e

# Script to create a desktop deployment package
# Usage: ./create-desktop-deployment.sh [option]
# Options: full, images, hybrid

OPTION=${1:-full}
OUTPUT_DIR="hims-desktop-deployment"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo "🚀 Creating HIMS Desktop Deployment Package"
echo "Option: $OPTION"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Clean up any existing deployment directory
if [ -d "$OUTPUT_DIR" ]; then
    echo "Cleaning up existing deployment directory..."
    rm -rf "$OUTPUT_DIR"
fi

mkdir -p "$OUTPUT_DIR"

case $OPTION in
    "full")
        echo -e "${GREEN}Creating Full Code Deployment Package...${NC}"
        
        # Copy backend
        echo "📦 Packaging backend..."
        mkdir -p "$OUTPUT_DIR/backend"
        tar -czf "$OUTPUT_DIR/backend.tar.gz" \
            --exclude='node_modules' \
            --exclude='dist' \
            --exclude='.next' \
            --exclude='.git' \
            --exclude='*.log' \
            -C backend .
        
        # Copy client
        echo "📦 Packaging frontend..."
        mkdir -p "$OUTPUT_DIR/client"
        tar -czf "$OUTPUT_DIR/client.tar.gz" \
            --exclude='node_modules' \
            --exclude='.next' \
            --exclude='dist' \
            --exclude='.git' \
            --exclude='*.log' \
            -C client .
        
        # Create setup script
        cat > "$OUTPUT_DIR/setup.sh" << 'SETUP_EOF'
#!/bin/bash
set -e

echo "🚀 Setting up HIMS Desktop Deployment..."

# Extract archives
echo "📦 Extracting backend..."
mkdir -p backend
tar -xzf backend.tar.gz -C backend

echo "📦 Extracting frontend..."
mkdir -p client
tar -xzf client.tar.gz -C client

# Configure backend .env
if [ ! -f backend/.env ]; then
    echo "📝 Creating backend/.env from template..."
    if [ -f backend/.env.example ]; then
        cp backend/.env.example backend/.env
    else
        cat > backend/.env << 'ENV_EOF'
NODE_ENV=production
PORT=3001
API_PREFIX=api

POSTGRES_USER=medical_user
POSTGRES_PASSWORD=CHANGE_THIS_SECURE_PASSWORD
POSTGRES_DB=medical_inventory
POSTGRES_PORT=5432

DATABASE_URL=postgresql://medical_user:CHANGE_THIS_SECURE_PASSWORD@postgres:5432/medical_inventory?schema=public

REDIS_HOST=redis
REDIS_PORT=6379

JWT_SECRET=CHANGE_THIS_TO_A_RANDOM_32_CHAR_STRING_MINIMUM
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=CHANGE_THIS_TO_A_DIFFERENT_RANDOM_32_CHAR_STRING
JWT_REFRESH_EXPIRES_IN=7d

CORS_ORIGINS=http://localhost:3000

THROTTLE_TTL=60
THROTTLE_LIMIT=100

LOG_LEVEL=info
SEED_DB=true
ENV_EOF
    fi
    echo "⚠️  IMPORTANT: Edit backend/.env and change passwords and secrets!"
fi

# Configure frontend .env.local
if [ ! -f client/.env.local ]; then
    echo "📝 Creating client/.env.local..."
    cat > client/.env.local << 'FRONTEND_ENV_EOF'
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002/api
FRONTEND_ENV_EOF
fi

# Create startup script
cat > start.sh << 'START_EOF'
#!/bin/bash
set -e

echo "🐳 Starting HIMS Services..."

cd backend

# Start infrastructure services
echo "Starting PostgreSQL and Redis..."
docker-compose up -d postgres redis

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check if database is ready
until docker-compose exec -T postgres pg_isready -U medical_user > /dev/null 2>&1; do
    echo "Waiting for PostgreSQL..."
    sleep 2
done

# Run migrations
echo "🔄 Running database migrations..."
docker-compose run --rm backend npm run prisma:migrate deploy || \
docker-compose run --rm backend npm run prisma:migrate

# Seed database
echo "🌱 Seeding database..."
docker-compose run --rm backend npm run seed || echo "⚠️  Seed script not found or failed"

# Start backend
echo "🚀 Starting backend..."
docker-compose up -d backend

# Start frontend
echo "🚀 Starting frontend..."
cd ../client
docker-compose -f ../backend/docker-compose.yml -f ../backend/docker-compose.full.yml up -d frontend-dev || \
(docker-compose -f ../backend/docker-compose.yml up -d frontend || echo "⚠️  Frontend start failed, check docker-compose.yml")

echo ""
echo "✅ HIMS is starting up!"
echo ""
echo "📊 Access the application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3002/api"
echo "   API Docs: http://localhost:3002/api-docs"
echo ""
echo "📝 View logs:"
echo "   docker-compose -f backend/docker-compose.yml logs -f"
echo ""
echo "🛑 Stop services:"
echo "   cd backend && docker-compose down"
START_EOF

chmod +x start.sh

# Create stop script
cat > stop.sh << 'STOP_EOF'
#!/bin/bash
echo "🛑 Stopping HIMS Services..."
cd backend
docker-compose down
cd ../client
docker-compose -f ../backend/docker-compose.yml down 2>/dev/null || true
echo "✅ Services stopped"
STOP_EOF

chmod +x stop.sh

# Create README
cat > README.md << 'README_EOF'
# HIMS Desktop Deployment

## Quick Start

1. **Install Docker Desktop** (if not already installed)
   - Download from: https://www.docker.com/products/docker-desktop

2. **Configure Environment**
   ```bash
   # Edit backend/.env and change:
   # - POSTGRES_PASSWORD
   # - JWT_SECRET
   # - JWT_REFRESH_SECRET
   ```

3. **Start Services**
   ```bash
   ./start.sh
   ```

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3002/api

## Commands

- Start: `./start.sh`
- Stop: `./stop.sh`
- View logs: `cd backend && docker-compose logs -f`
- Restart: `./stop.sh && ./start.sh`

## Troubleshooting

- Check Docker is running: `docker ps`
- Check logs: `cd backend && docker-compose logs`
- Restart services: `cd backend && docker-compose restart`

For detailed documentation, see LOCAL_DESKTOP_DEPLOYMENT_GUIDE.md
README_EOF

echo "✅ Full deployment package created!"
        ;;
        
    "images")
        echo -e "${GREEN}Creating Docker Images Deployment Package...${NC}"
        echo -e "${YELLOW}⚠️  This option requires Docker to be running and images to be built first${NC}"
        
        cd backend
        
        # Build production images
        echo "🔨 Building production images..."
        docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
        
        # Save images
        echo "💾 Saving Docker images..."
        docker save $(docker-compose config | grep image: | awk '{print $2}' | head -1) -o "$OUTPUT_DIR/postgres-image.tar" 2>/dev/null || \
        docker save postgres:15-alpine -o "$OUTPUT_DIR/postgres-image.tar"
        
        docker save $(docker-compose config | grep image: | awk '{print $2}' | tail -1) -o "$OUTPUT_DIR/redis-image.tar" 2>/dev/null || \
        docker save redis:7-alpine -o "$OUTPUT_DIR/redis-image.tar"
        
        # Get image names from docker-compose
        BACKEND_IMAGE=$(docker-compose config | grep -A 5 "backend:" | grep image: | awk '{print $2}' || echo "backend_backend:latest")
        FRONTEND_IMAGE=$(docker-compose config | grep -A 5 "frontend:" | grep image: | awk '{print $2}' || echo "frontend_frontend:latest")
        
        # Save backend and frontend images (need to check actual image names)
        echo "💾 Saving application images..."
        docker images | grep backend | head -1 | awk '{print $1":"$2}' | xargs -I {} docker save {} -o "$OUTPUT_DIR/backend-image.tar" || \
        docker save backend_backend:latest -o "$OUTPUT_DIR/backend-image.tar" 2>/dev/null || \
        echo "⚠️  Backend image not found, you may need to build it first"
        
        docker images | grep frontend | head -1 | awk '{print $1":"$2}' | xargs -I {} docker save {} -o "$OUTPUT_DIR/frontend-image.tar" || \
        docker save frontend_frontend:latest -o "$OUTPUT_DIR/frontend-image.tar" 2>/dev/null || \
        echo "⚠️  Frontend image not found, you may need to build it first"
        
        cd ..
        
        # Copy docker-compose files
        cp backend/docker-compose.yml "$OUTPUT_DIR/"
        cp backend/docker-compose.prod.yml "$OUTPUT_DIR/"
        
        # Create load and start script
        cat > "$OUTPUT_DIR/load-and-start.sh" << 'LOAD_EOF'
#!/bin/bash
set -e

echo "📦 Loading Docker images..."

for img in postgres-image.tar redis-image.tar backend-image.tar frontend-image.tar; do
    if [ -f "$img" ]; then
        echo "Loading $img..."
        docker load -i "$img"
    else
        echo "⚠️  $img not found, skipping..."
    fi
done

echo "🚀 Starting services..."
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

echo "⏳ Waiting for services..."
sleep 15

echo "🔄 Running migrations..."
docker-compose exec -T backend npm run prisma:migrate deploy || true

echo "🌱 Seeding database..."
docker-compose exec -T backend npm run seed || true

echo "✅ Deployment complete!"
LOAD_EOF

        chmod +x "$OUTPUT_DIR/load-and-start.sh"
        
        echo "✅ Images deployment package created!"
        ;;
        
    "hybrid")
        echo -e "${GREEN}Creating Hybrid Deployment Package...${NC}"
        
        # Copy Dockerfiles
        cp backend/Dockerfile "$OUTPUT_DIR/backend-Dockerfile"
        cp client/Dockerfile "$OUTPUT_DIR/client-Dockerfile"
        
        # Copy docker-compose files
        cp backend/docker-compose.yml "$OUTPUT_DIR/"
        cp backend/docker-compose.prod.yml "$OUTPUT_DIR/"
        
        # Create build context archives
        echo "📦 Creating build contexts..."
        tar -czf "$OUTPUT_DIR/backend-context.tar.gz" \
            --exclude='node_modules' \
            --exclude='dist' \
            --exclude='.next' \
            --exclude='.git' \
            --exclude='*.log' \
            -C backend .
        
        tar -czf "$OUTPUT_DIR/client-context.tar.gz" \
            --exclude='node_modules' \
            --exclude='.next' \
            --exclude='dist' \
            --exclude='.git' \
            --exclude='*.log' \
            -C client .
        
        # Create setup script
        cat > "$OUTPUT_DIR/setup.sh" << 'HYBRID_SETUP_EOF'
#!/bin/bash
set -e

echo "🚀 Setting up HIMS Hybrid Deployment..."

# Extract contexts
mkdir -p backend client
tar -xzf backend-context.tar.gz -C backend
tar -xzf client-context.tar.gz -C client

# Update docker-compose.yml paths
sed -i.bak 's|context: .|context: ./backend|g' docker-compose.yml
sed -i.bak 's|context: ../client|context: ./client|g' docker-compose.yml || true
sed -i.bak 's|dockerfile: Dockerfile|dockerfile: ../backend-Dockerfile|g' docker-compose.yml || true

# Configure .env
if [ ! -f .env ]; then
    cp backend/.env.example .env 2>/dev/null || cat > .env << 'ENV_EOF'
NODE_ENV=production
PORT=3001
POSTGRES_USER=medical_user
POSTGRES_PASSWORD=CHANGE_THIS
POSTGRES_DB=medical_inventory
DATABASE_URL=postgresql://medical_user:CHANGE_THIS@postgres:5432/medical_inventory?schema=public
JWT_SECRET=CHANGE_THIS_TO_RANDOM_32_CHARS
JWT_REFRESH_SECRET=CHANGE_THIS_TO_DIFFERENT_32_CHARS
CORS_ORIGINS=http://localhost:3000
ENV_EOF
    echo "⚠️  Edit .env file before building!"
fi

echo "✅ Setup complete!"
echo "Next: Edit .env, then run: docker-compose -f docker-compose.yml -f docker-compose.prod.yml build && docker-compose up -d"
HYBRID_SETUP_EOF

        chmod +x "$OUTPUT_DIR/setup.sh"
        
        echo "✅ Hybrid deployment package created!"
        ;;
        
    *)
        echo "❌ Invalid option: $OPTION"
        echo "Usage: $0 [full|images|hybrid]"
        exit 1
        ;;
esac

# Create final package
PACKAGE_NAME="hims-desktop-deployment-${OPTION}-${TIMESTAMP}.tar.gz"
echo ""
echo "📦 Creating final package: $PACKAGE_NAME"
tar -czf "$PACKAGE_NAME" "$OUTPUT_DIR"

echo ""
echo -e "${GREEN}✅ Deployment package created successfully!${NC}"
echo ""
echo "📦 Package: $PACKAGE_NAME"
echo "📁 Contents: $OUTPUT_DIR/"
echo ""
echo "📋 Next steps:"
echo "   1. Transfer $PACKAGE_NAME to the desktop"
echo "   2. Extract: tar -xzf $PACKAGE_NAME"
echo "   3. Follow instructions in the extracted directory"
echo ""
echo "📖 For detailed instructions, see: LOCAL_DESKTOP_DEPLOYMENT_GUIDE.md"


