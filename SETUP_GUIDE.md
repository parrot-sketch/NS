# 🚀 Setup & Installation Guide

## Quick Start (Docker - Recommended)

### Prerequisites
- Docker & Docker Compose installed
- Git installed

### Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd parrot
   ```

2. **Start Backend Services**
   ```bash
   cd backend
   docker-compose up -d
   ```
   This starts:
   - PostgreSQL database
   - Redis cache
   - Backend API server

3. **Start Frontend**
   ```bash
   cd ../client
   npm install
   npm run dev
   ```

4. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000
   - API Docs: http://localhost:4000/api

5. **Create First User**
   - Navigate to http://localhost:3000/auth/register
   - Fill in registration form
   - Log in with your credentials

---

## Manual Setup

### Backend Setup

1. **Install Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/inventory_db"
   REDIS_URL="redis://localhost:6379"
   JWT_SECRET="your-secret-key-min-32-chars"
   JWT_REFRESH_SECRET="your-refresh-secret-min-32-chars"
   PORT=4000
   FRONTEND_URL="http://localhost:3000"
   ```

3. **Setup Database**
   ```bash
   # Run migrations
   npx prisma migrate dev
   
   # Generate Prisma client
   npx prisma generate
   
   # (Optional) Seed database
   npx prisma db seed
   ```

4. **Start Backend**
   ```bash
   # Development
   npm run start:dev
   
   # Production
   npm run build
   npm run start:prod
   ```

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd client
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000/api
   ```

3. **Start Frontend**
   ```bash
   npm run dev
   ```

---

## Database Setup

### Using Docker (Recommended)

The `docker-compose.yml` in the backend directory automatically sets up PostgreSQL and Redis.

### Manual PostgreSQL Setup

1. **Install PostgreSQL 15.x**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install postgresql-15
   
   # macOS
   brew install postgresql@15
   ```

2. **Create Database**
   ```bash
   createdb inventory_db
   ```

3. **Update DATABASE_URL** in `.env`

### Manual Redis Setup

1. **Install Redis 7.x**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install redis-server
   
   # macOS
   brew install redis
   ```

2. **Start Redis**
   ```bash
   redis-server
   ```

---

## First-Time Setup Wizard

After logging in for the first time:

1. **Dashboard** shows "Getting Started" section
2. **Follow setup wizards**:
   - Configure Inventory → Add products
   - Configure Purchases → Add vendors
   - Configure Sales → Add customers
   - Dispatch Setup → Learn about fulfillment

3. **Or skip wizards** and use direct navigation

---

## Verification

### Check Backend
```bash
curl http://localhost:4000/health
# Should return: {"status":"ok"}
```

### Check Frontend
- Open http://localhost:3000
- Should see login/register page

### Check Database
```bash
cd backend
npx prisma studio
# Opens database GUI at http://localhost:5555
```

---

## Troubleshooting

### Port Already in Use

**Backend (4000):**
```bash
# Find process
lsof -i :4000
# Kill process
kill -9 <PID>
```

**Frontend (3000):**
```bash
# Find process
lsof -i :3000
# Kill process
kill -9 <PID>
```

### Database Connection Error

1. Check PostgreSQL is running:
   ```bash
   sudo systemctl status postgresql
   ```

2. Check DATABASE_URL in `.env`

3. Verify database exists:
   ```bash
   psql -l | grep inventory_db
   ```

### Redis Connection Error

1. Check Redis is running:
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

2. Check REDIS_URL in `.env`

### Migration Errors

```bash
# Reset database (WARNING: Deletes all data)
cd backend
npx prisma migrate reset

# Or create fresh migration
npx prisma migrate dev --name init
```

---

## Production Deployment

See:
- `/backend/aws/deployment-guide.md` for AWS deployment
- `/backend/Dockerfile` for containerization
- `/backend/docker-compose.prod.yml` for production Docker setup

---

## Next Steps

After setup:
1. Read [USER_GUIDE.md](./USER_GUIDE.md) for usage instructions
2. Review [CORE_FUNCTIONALITY_STATUS.md](./CORE_FUNCTIONALITY_STATUS.md) for feature list
3. Check API documentation at http://localhost:4000/api

