# Healthcare Management System - Installation Guide

## Quick Start

This guide will help you set up and run the Healthcare Management System on your computer using Docker.

---

## Prerequisites

Before you begin, make sure you have the following installed:

1. **Docker Desktop** (or Docker Engine + Docker Compose)
   - Download from: https://www.docker.com/products/docker-desktop
   - Make sure Docker is running before proceeding

2. **Git** (for downloading the code)
   - Download from: https://git-scm.com/downloads

3. **Internet Connection** (required for initial setup)

---

## Installation Steps

### Step 1: Get the Code

1. **Clone the repository from GitHub:**
   ```bash
   git clone <your-github-repo-url>
   cd parrot
   ```

   Replace `<your-github-repo-url>` with your actual GitHub repository URL.

### Step 2: Navigate to Backend Folder

```bash
cd backend
```

### Step 3: Configure Environment (Optional)

The system comes with default settings that work out of the box. If you need to customize settings:

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit the `.env` file with your preferred settings (optional for basic setup)

### Step 4: Start the System

Run this single command to start everything:

```bash
docker-compose up -d --build
```

This will:
- Download and build all required components
- Start the database
- Start the backend server
- Start the frontend application
- Set up everything automatically

**First-time setup may take 5-10 minutes** as it downloads and builds everything.

### Step 5: Access the System

Once everything is running, open your web browser and go to:

**http://localhost:3000**

You should see the login page.

---

## Default Login Credentials

After the first startup, you can log in with:

- **Email:** `admin@medical.com`
- **Password:** (Check the setup documentation or contact support)

---

## Stopping the System

To stop all services:

```bash
cd backend
docker-compose down
```

To stop and remove all data (fresh start):

```bash
cd backend
docker-compose down -v
```

---

## Starting the System Again

After stopping, to start again:

```bash
cd backend
docker-compose up -d
```

---

## Troubleshooting

### Port Already in Use

If you see an error about ports being in use:

1. Check what's using the ports:
   - Port 3000 (Frontend)
   - Port 3002 (Backend API)
   - Port 5433 (Database)
   - Port 6380 (Redis)

2. Either stop the conflicting service or change the ports in `docker-compose.yml`

### Docker Not Running

Make sure Docker Desktop is running. You should see the Docker icon in your system tray.

### Services Not Starting

1. Check Docker logs:
   ```bash
   cd backend
   docker-compose logs
   ```

2. Check individual service logs:
   ```bash
   docker-compose logs backend
   docker-compose logs frontend
   docker-compose logs postgres
   ```

### Database Issues

If the database doesn't start properly:

1. Stop all services:
   ```bash
   docker-compose down -v
   ```

2. Start again:
   ```bash
   docker-compose up -d --build
   ```

---

## System Structure

The system consists of four main folders:

- **backend/** - Server and database logic
- **client/** - Web interface
- **infra/** - Infrastructure configuration (for cloud deployment)
- **scripts/** - Deployment and utility scripts

For local deployment, you only need to work with the **backend/** folder.

---

## Updating the System

To get the latest updates:

1. **Pull latest code:**
   ```bash
   git pull
   ```

2. **Rebuild and restart:**
   ```bash
   cd backend
   docker-compose up -d --build
   ```

---

## Getting Help

If you encounter any issues:

1. Check the logs: `docker-compose logs`
2. Review the troubleshooting section above
3. Contact support with:
   - Error messages
   - What you were trying to do
   - System information (OS, Docker version)

---

## What Gets Installed

When you run the system, it automatically sets up:

- **PostgreSQL Database** - Stores all your data
- **Redis Cache** - Improves system performance
- **Backend API** - Handles all business logic
- **Frontend Application** - The web interface you interact with

All of these run in isolated containers, so they won't interfere with other software on your computer.

---

## Data Storage

Your data is stored in Docker volumes, which means:

- Data persists even if you stop the containers
- Data is stored on your local machine
- To completely remove data, use `docker-compose down -v`

---

## Next Steps

After installation:

1. Log in to the system
2. Complete the initial setup wizard
3. Create your first user accounts
4. Start using the system!

For detailed user guides, please refer to the user documentation.
