# 📁 Project Structure Explanation

## Current Setup

```
/home/bkg/parrot/                    # Project root (contains multiple projects)
│
├── backend/                         # ✅ Medical Inventory/HIMS Backend
│   ├── src/                        # NestJS application
│   ├── prisma/                     # Database schema
│   ├── docker-compose.yml          # Runs entire system locally
│   └── ...
│
├── client/                         # ✅ Medical Inventory/HIMS Frontend
│   ├── src/                        # Next.js application
│   └── ...
│
├── infra/                          # ✅ Terraform Infrastructure
│   └── terraform/                  # AWS infrastructure code
│
├── scripts/                        # ✅ Deployment Scripts
│   └── deploy-to-production.sh    # Runs from parrot folder
│
├── [Unrelated Projects]/           # ❌ Excluded from git
│   ├── App-Store-React-Native-App/
│   ├── iHosi/
│   ├── project-bull/
│   └── ...
│
└── [Project Documentation]/        # ✅ Tracked (HIMS, GIT, PROJECT docs)
    ├── HIMS_*.md
    ├── GIT_*.md
    └── ...
```

## Why Initialize Git in `/home/bkg/parrot/`?

### ✅ Reasons:

1. **Deployment Scripts Run from Root**
   - `scripts/deploy-to-production.sh` runs from `/home/bkg/parrot/`
   - Scripts reference `backend/`, `client/`, `infra/` relative to root
   - Terraform runs from `infra/terraform/` but is managed from root

2. **Docker Compose Runs from Backend**
   - `backend/docker-compose.yml` runs entire system
   - But deployment coordination happens at root level

3. **Unified Project Management**
   - Backend, frontend, and infrastructure are one unified system
   - HIMS will extend all three components
   - Single repository makes coordination easier

4. **Other Projects Remain Untracked**
   - `.gitignore` excludes all unrelated projects
   - Only medical inventory/HIMS system is tracked
   - Other projects continue to work independently

## Git Repository Scope

### ✅ **Tracked** (Medical Inventory/HIMS System):
- `backend/` - Backend code
- `client/` - Frontend code  
- `infra/` - Terraform infrastructure
- `scripts/` - Deployment scripts
- Project documentation (`HIMS_*.md`, `GIT_*.md`, etc.)

### ❌ **Excluded** (Unrelated Projects):
- `App-Store-React-Native-App/`
- `iHosi/`
- `project-bull/`
- `dual-dimension-consulting/`
- `fullstack-healthcare/`
- All other unrelated folders

## Workflow

### Development
```bash
# Work on feature branch
cd /home/bkg/parrot
git checkout hims/patient/core

# Backend changes
cd backend
docker-compose up -d
# Make changes...

# Frontend changes  
cd ../client
npm run dev
# Make changes...

# Commit from root
cd /home/bkg/parrot
git add backend/ client/
git commit -m "feat(hims): add patient management"
```

### Deployment
```bash
# Deploy from root (as current setup)
cd /home/bkg/parrot
./scripts/deploy-to-production.sh
```

## Benefits of This Structure

1. ✅ **Deployment Scripts Work**: Scripts run from root as designed
2. ✅ **Docker Works**: Backend Docker Compose runs from `backend/` folder
3. ✅ **Clean Separation**: Unrelated projects excluded via `.gitignore`
4. ✅ **Unified Management**: All HIMS/inventory code in one repo
5. ✅ **No Disruption**: Other projects unaffected by git initialization

This structure maintains your current workflow while adding proper version control for the medical inventory/HIMS system.

