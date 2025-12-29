# Deployment Guide - Client Installation

## Overview

This guide explains how to deploy the Healthcare Management System on a client's machine using Docker. The system is designed to run entirely in Docker containers, making installation simple and consistent.

---

## Prerequisites

### Required Software

1. **Docker Desktop** (or Docker Engine + Docker Compose)
   - **Windows/Mac**: Download from https://www.docker.com/products/docker-desktop
   - **Linux**: Install Docker Engine and Docker Compose
   - **Verify Installation**: Open terminal and run `docker --version`

2. **Git** (for downloading the code)
   - Download from https://git-scm.com/downloads
   - **Verify Installation**: Run `git --version`

### System Requirements

- **RAM**: Minimum 4GB, Recommended 8GB+
- **Disk Space**: At least 10GB free space
- **Operating System**: Windows 10+, macOS 10.15+, or Linux
- **Internet Connection**: Required for initial setup and updates

---

## Installation Process

### Step 1: Clone the Repository

1. **Get the GitHub repository URL** from your developer

2. **Open a terminal/command prompt** and navigate to where you want to install the system

3. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd parrot
   ```

   Replace `<repository-url>` with the actual GitHub URL provided.

### Step 2: Run the Setup Script (Recommended)

The easiest way to set up the system:

```bash
cd scripts
chmod +x setup-client-machine.sh
./setup-client-machine.sh
```

This script will:
- Check if Docker is installed and running
- Verify all prerequisites
- Create necessary configuration files
- Start the entire system

### Step 3: Manual Setup (Alternative)

If you prefer to set up manually:

1. **Navigate to the backend folder:**
   ```bash
   cd backend
   ```

2. **Create environment file (optional):**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` if you need to change default settings (usually not required).

3. **Start the system:**
   ```bash
   docker-compose up -d --build
   ```

### Step 4: Wait for Services to Start

The first-time setup takes **5-10 minutes** as it:
- Downloads Docker images
- Builds the application
- Sets up the database
- Runs initial migrations
- Seeds default data

You can monitor progress by watching the logs:
```bash
docker-compose logs -f
```

### Step 5: Access the System

Once everything is running, open your web browser and navigate to:

**http://localhost:3000**

You should see the login page.

---

## Verification

### Check if Services are Running

```bash
cd backend
docker-compose ps
```

You should see 4 services running:
- `medical-inventory-db` (PostgreSQL)
- `medical-inventory-redis` (Redis)
- `medical-inventory-backend` (Backend API)
- `medical-inventory-frontend` (Frontend)

### Check Service Health

```bash
# Check backend health
curl http://localhost:3002/api/health

# Check frontend
curl http://localhost:3000
```

---

## Daily Usage

### Starting the System

After the initial setup, to start the system:

```bash
cd backend
docker-compose up -d
```

### Stopping the System

To stop all services:

```bash
cd backend
docker-compose down
```

### Restarting the System

To restart:

```bash
cd backend
docker-compose restart
```

Or:

```bash
cd backend
docker-compose down
docker-compose up -d
```

---

## Updating the System

When new updates are available:

1. **Stop the system:**
   ```bash
   cd backend
   docker-compose down
   ```

2. **Pull latest code:**
   ```bash
   cd ..
   git pull
   ```

3. **Rebuild and start:**
   ```bash
   cd backend
   docker-compose up -d --build
   ```

---

## Configuration

### Environment Variables

The system uses a `.env` file in the `backend/` directory for configuration.

**Default settings work out of the box**, but you can customize:

- **Database Password**: `POSTGRES_PASSWORD`
- **Security Keys**: `JWT_SECRET`, `JWT_REFRESH_SECRET` (change in production!)
- **Ports**: `PORT`, `FRONTEND_PORT`, `POSTGRES_PORT`, `REDIS_PORT`
- **Email Settings**: `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`

### Port Configuration

Default ports:
- **Frontend**: 3000
- **Backend API**: 3002
- **Database**: 5433
- **Redis**: 6380

If these ports conflict with other software, change them in `docker-compose.yml` or `.env`.

---

## Troubleshooting

### Problem: Port Already in Use

**Solution:**
1. Identify which port is in use
2. Change the port in `docker-compose.yml` or `.env`
3. Restart: `docker-compose down && docker-compose up -d`

### Problem: Docker Not Running

**Solution:**
- Start Docker Desktop
- Wait for it to fully start (check system tray icon)
- Try again

### Problem: Services Won't Start

**Solution:**
1. Check Docker is running: `docker ps`
2. Check logs: `docker-compose logs`
3. Try rebuilding: `docker-compose up -d --build --force-recreate`

### Problem: Database Errors

**Solution:**
1. Stop everything: `docker-compose down -v`
2. Start fresh: `docker-compose up -d --build`
3. This will reset the database (data will be lost)

### Problem: Frontend Not Loading

**Solution:**
1. Check if frontend container is running: `docker-compose ps`
2. Check frontend logs: `docker-compose logs frontend`
3. Wait a few minutes - first build takes time
4. Try accessing: http://localhost:3000

### Problem: Can't Connect to Backend

**Solution:**
1. Check backend logs: `docker-compose logs backend`
2. Verify backend is running: `docker-compose ps backend`
3. Check if port 3002 is accessible: `curl http://localhost:3002/api/health`

---

## Logs and Monitoring

### View All Logs

```bash
cd backend
docker-compose logs -f
```

### View Specific Service Logs

```bash
# Backend
docker-compose logs -f backend

# Frontend
docker-compose logs -f frontend

# Database
docker-compose logs -f postgres

# Redis
docker-compose logs -f redis
```

### Check Service Status

```bash
docker-compose ps
```

---

## Data Management

### Backup Data

Your data is stored in Docker volumes. To backup:

```bash
# List volumes
docker volume ls

# Backup database volume
docker run --rm -v medical-inventory_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres-backup.tar.gz /data
```

### Restore Data

```bash
# Restore database volume
docker run --rm -v medical-inventory_postgres_data:/data -v $(pwd):/backup alpine sh -c "cd /data && tar xzf /backup/postgres-backup.tar.gz"
```

### Reset Everything

To completely reset the system (removes all data):

```bash
cd backend
docker-compose down -v
docker-compose up -d --build
```

---

## Security Considerations

### Production Deployment

For production use:

1. **Change all default passwords** in `.env`
2. **Use strong JWT secrets** (at least 32 characters)
3. **Configure proper CORS origins**
4. **Set up SSL/TLS** (HTTPS)
5. **Regular backups**
6. **Firewall rules** to restrict access
7. **Keep Docker updated**

### Default Credentials

After first startup, change the default admin password immediately.

---

## Support

### Getting Help

If you encounter issues:

1. **Check the logs**: `docker-compose logs`
2. **Review this guide**: Check the troubleshooting section
3. **Contact support** with:
   - Error messages from logs
   - What you were trying to do
   - Your operating system
   - Docker version: `docker --version`

### Useful Commands Reference

```bash
# Start system
cd backend && docker-compose up -d

# Stop system
cd backend && docker-compose down

# View logs
cd backend && docker-compose logs -f

# Check status
cd backend && docker-compose ps

# Restart a service
cd backend && docker-compose restart backend

# Rebuild everything
cd backend && docker-compose up -d --build

# Reset database
cd backend && docker-compose down -v && docker-compose up -d --build
```

---

## Next Steps

After successful installation:

1. **Log in** to the system at http://localhost:3000
2. **Complete the setup wizard** (if shown)
3. **Create user accounts** for your team
4. **Configure departments and locations**
5. **Start using the system!**

For user guides and documentation, please refer to the user documentation provided.

---

## System Architecture

The system consists of:

- **Frontend** (Next.js) - Web interface on port 3000
- **Backend** (NestJS) - API server on port 3002
- **Database** (PostgreSQL) - Data storage on port 5433
- **Cache** (Redis) - Performance cache on port 6380

All services communicate through Docker's internal network and are isolated from your system.

---

*Last Updated: $(date)*

