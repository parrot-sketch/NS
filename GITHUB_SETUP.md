# GitHub Setup & Deployment Guide

## Overview

This guide explains how to set up the code on GitHub and deploy it to a client's machine.

---

## Step 1: Prepare the Repository

### Option A: Single Repository (Recommended)

Keep everything in one repository with this structure:

```
parrot/
├── backend/          # Backend code and docker-compose.yml
├── client/           # Frontend code
├── infra/            # Infrastructure code (Terraform, etc.)
├── scripts/          # Deployment scripts
├── README.md         # Main installation guide
└── .gitignore        # Git ignore rules
```

**Advantages:**
- Single repository to manage
- Easy to clone
- All code in one place
- Simpler version control

### Option B: Separate Repositories

If you prefer separate repositories:
- `parrot-backend` - Backend code
- `parrot-client` - Frontend code
- `parrot-infra` - Infrastructure code
- `parrot-scripts` - Deployment scripts

**Note:** This requires more complex setup and coordination.

---

## Step 2: Initialize Git Repository

If not already initialized:

```bash
cd /home/bkg/parrot
git init
git add .
git commit -m "Initial commit - Healthcare Management System"
```

---

## Step 3: Create GitHub Repository

1. **Go to GitHub** and create a new repository
   - Name: `parrot` or `healthcare-management-system`
   - Description: "Healthcare Management System - Patient, Theatre, Inventory, and Billing Management"
   - Visibility: Private (recommended) or Public
   - **Do NOT** initialize with README, .gitignore, or license (we already have these)

2. **Copy the repository URL** (HTTPS or SSH)

---

## Step 4: Push to GitHub

```bash
# Add remote (replace with your GitHub URL)
git remote add origin https://github.com/yourusername/parrot.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## Step 5: Client Deployment

### On Client's Machine

1. **Install Prerequisites:**
   - Docker Desktop: https://www.docker.com/products/docker-desktop
   - Git: https://git-scm.com/downloads

2. **Clone the Repository:**
   ```bash
   git clone https://github.com/yourusername/parrot.git
   cd parrot
   ```

3. **Run Setup Script:**
   ```bash
   chmod +x scripts/setup-client-machine.sh
   ./scripts/setup-client-machine.sh
   ```

   Or manually:
   ```bash
   cd backend
   docker-compose up -d --build
   ```

4. **Access the System:**
   - Open browser: http://localhost:3000
   - Login with default credentials

---

## Repository Structure for GitHub

### What to Include

✅ **Include:**
- All source code (`backend/src/`, `client/src/`)
- Configuration files (`docker-compose.yml`, `Dockerfile`, etc.)
- Documentation (`README.md`, guides)
- Scripts (`scripts/`)
- Infrastructure code (`infra/`)
- `.gitignore` files

❌ **Exclude (via .gitignore):**
- `node_modules/` (installed in Docker)
- `.env` files (sensitive data)
- `dist/`, `.next/`, `build/` (build outputs)
- Docker volumes and data
- IDE files (`.vscode/`, `.idea/`)
- Log files

---

## Environment Configuration

### For Development/Testing

The system works with default settings. No `.env` file needed for basic setup.

### For Production

Create `.env` file in `backend/` directory with:

```env
# Security (CHANGE THESE!)
POSTGRES_PASSWORD=your-strong-password-here
JWT_SECRET=your-very-long-random-secret-key-min-32-chars
JWT_REFRESH_SECRET=your-very-long-random-refresh-secret-min-32-chars

# Ports (if default ports conflict)
PORT=3002
FRONTEND_PORT=3000
POSTGRES_PORT=5433
REDIS_PORT=6380

# CORS (for production)
CORS_ORIGINS=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002/api
```

**Important:** Never commit `.env` files to GitHub!

---

## Updating the System

### On Client's Machine

When updates are available:

```bash
# Navigate to project
cd parrot

# Pull latest code
git pull

# Rebuild and restart
cd backend
docker-compose down
docker-compose up -d --build
```

---

## Security Best Practices

### Before Pushing to GitHub

1. **Review `.gitignore`** - Make sure sensitive files are excluded
2. **Check for secrets** - No passwords, API keys, or tokens in code
3. **Use environment variables** - All secrets should be in `.env` files
4. **Private repository** - Use private repo for production code

### After Cloning on Client Machine

1. **Create `.env` file** with secure passwords
2. **Change default credentials** immediately
3. **Set up firewall rules** if needed
4. **Regular backups** of database

---

## Troubleshooting

### Git Issues

**Problem:** Can't push to GitHub
- Check you have write access to the repository
- Verify remote URL: `git remote -v`
- Check authentication (SSH keys or GitHub token)

**Problem:** Large files
- Use `.gitignore` to exclude large files
- Consider Git LFS for large assets

### Deployment Issues

See `DEPLOYMENT_GUIDE.md` for detailed troubleshooting.

---

## Quick Reference

### Initial Setup (One Time)

```bash
# On your machine
cd /home/bkg/parrot
git init
git add .
git commit -m "Initial commit"
git remote add origin <github-url>
git push -u origin main
```

### Client Setup (One Time)

```bash
# On client machine
git clone <github-url>
cd parrot
./scripts/setup-client-machine.sh
```

### Daily Usage

```bash
# Start
cd parrot/backend && docker-compose up -d

# Stop
cd parrot/backend && docker-compose down

# Update
cd parrot && git pull && cd backend && docker-compose up -d --build
```

---

## Support

For issues with:
- **Git/GitHub**: Check Git documentation
- **Docker**: Check Docker documentation
- **System Setup**: See `DEPLOYMENT_GUIDE.md`
- **Application Issues**: Contact support

---

*This guide assumes you're using a single repository. Adjust if using multiple repositories.*

