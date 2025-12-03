# 🔀 Git Setup & Branch Strategy for HIMS Development

## Current Structure

```
/home/bkg/parrot/
├── backend/          # NestJS backend (Docker Compose)
├── client/          # Next.js frontend
├── infra/           # Terraform infrastructure
└── scripts/         # Deployment scripts
```

## 🎯 Recommended Git Repository Structure

### Option 1: Monorepo (Recommended)
**Single repository containing medical inventory/HIMS system only**

```
parrot/                    # Root repository (contains other projects, but git ignores them)
├── .git/
├── backend/               # Backend code (tracked)
├── client/                # Frontend code (tracked)
├── infra/                 # Terraform code (tracked)
├── scripts/               # Deployment scripts (tracked)
├── [other projects]/      # Excluded via .gitignore
└── README.md              # Project documentation (tracked)
```

**Advantages:**
- ✅ Single repository to manage
- ✅ Easier to coordinate changes across backend/frontend/infra
- ✅ Atomic commits across modules
- ✅ Simpler CI/CD pipeline
- ✅ Deployment scripts run from project root
- ✅ Other projects in parrot folder remain untracked

### Option 2: Multi-Repo (Alternative)
**Separate repositories for each component**

```
parrot-backend/           # Backend repository
parrot-client/            # Frontend repository
parrot-infra/             # Infrastructure repository
```

**Advantages:**
- ✅ Independent versioning
- ✅ Separate access control
- ✅ Can deploy independently

**Recommendation: Use Option 1 (Monorepo)** for better coordination between HIMS and Inventory modules.

---

## 📋 Git Initialization Steps

### Step 1: Initialize Git Repository

```bash
# Navigate to parrot folder
cd /home/bkg/parrot

# Initialize git repository
git init

# Create .gitignore
cat > .gitignore << 'EOF'
# Dependencies
node_modules/
**/node_modules/

# Build outputs
dist/
build/
.next/
out/
*.tsbuildinfo

# Environment variables
.env
.env.local
.env.*.local
*.env

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Docker
docker-compose.override.yml

# Terraform
*.tfstate
*.tfstate.*
.terraform/
.terraform.lock.hcl

# AWS
.aws/
*.pem

# Temporary files
*.tmp
*.temp
.cache/

# Database
*.db
*.sqlite

# Prisma
prisma/migrations/.migration_lock.toml

# Exclude unrelated projects in parrot folder
# Add any other projects/folders you want to exclude
App-Store-React-Native-App/
project-bull/
sch-management-system/
dual-dimension-consulting/
fullstack-healthcare/
# Add other unrelated project folders here

# But explicitly include our project folders
!backend/
!client/
!infra/
!scripts/
EOF

# Initial commit
git add .
git commit -m "chore: initial commit - inventory management system"
```

### Step 2: Create Branch Structure

```bash
# Create develop branch
git checkout -b develop

# Create HIMS feature branches
git checkout -b hims/infrastructure/database-schema
git checkout develop

git checkout -b hims/patient/core
git checkout develop

git checkout -b hims/appointment/core
git checkout develop

git checkout -b hims/ehr/core
git checkout develop

git checkout -b hims/lab/core
git checkout develop

git checkout -b hims/pharmacy/core
git checkout develop

# List all branches
git branch -a
```

### Step 3: Set Up Remote Repository (GitHub)

```bash
# Create repository on GitHub first, then:
git remote add origin https://github.com/your-org/parrot.git
git branch -M main
git push -u origin main
git push -u origin develop

# Push all feature branches
git push -u origin hims/infrastructure/database-schema
git push -u origin hims/patient/core
git push -u origin hims/appointment/core
git push -u origin hims/ehr/core
git push -u origin hims/lab/core
git push -u origin hims/pharmacy/core
```

---

## 🌿 Branch Strategy

### Branch Hierarchy

```
main (production)
  └── develop (integration)
       ├── hims/infrastructure/database-schema
       ├── hims/patient/core
       ├── hims/appointment/core
       ├── hims/ehr/core
       ├── hims/lab/core
       └── hims/pharmacy/core
```

### Branch Naming Convention

```
{hims}/{module}/{feature}
```

Examples:
- `hims/infrastructure/database-schema` - Database schema changes
- `hims/patient/core` - Patient management core features
- `hims/patient/search` - Patient search functionality
- `hims/appointment/core` - Appointment scheduling core
- `hims/appointment/calendar` - Calendar view feature
- `hims/ehr/core` - EHR core functionality
- `hims/lab/core` - Laboratory system core
- `hims/pharmacy/core` - Pharmacy management core

---

## 🔄 Development Workflow

### Starting a New Feature

```bash
# 1. Ensure you're on develop and up to date
git checkout develop
git pull origin develop

# 2. Create feature branch
git checkout -b hims/patient/core

# 3. Make changes
# ... work on patient management ...

# 4. Commit changes
git add .
git commit -m "feat(hims): add patient management module

- Add Patient model to Prisma schema
- Create patient service and controller
- Add patient CRUD endpoints
- Implement patient search functionality"

# 5. Push branch
git push -u origin hims/patient/core
```

### Merging to Develop (Integration Testing)

```bash
# 1. Switch to develop
git checkout develop
git pull origin develop

# 2. Merge feature branch
git merge hims/patient/core

# 3. Test integration locally
cd backend
docker-compose up -d
# Run tests, test integration

# 4. Push to develop
git push origin develop
```

### Merging to Main (Production)

```bash
# 1. Ensure develop is stable and tested
git checkout develop
git pull origin develop

# 2. Merge to main
git checkout main
git pull origin main
git merge develop

# 3. Tag release
git tag -a v1.0.0-hims-phase1 -m "HIMS Phase 1: Patient Management"
git push origin main --tags

# 4. Deploy using Terraform
cd /home/bkg/parrot
./scripts/deploy-to-production.sh
```

---

## 🐳 Docker & Local Development

### Working with Branches Locally

```bash
# Switch to feature branch
git checkout hims/patient/core

# Backend changes require Docker rebuild
cd backend
docker-compose down
docker-compose build
docker-compose up -d

# Frontend changes (hot reload)
cd ../client
npm run dev
```

### Database Migrations Across Branches

```bash
# When switching branches with schema changes
cd backend

# Backup current database (optional)
docker-compose exec postgres pg_dump -U postgres inventory > backup.sql

# Reset database for new schema
docker-compose down -v
docker-compose up -d
docker-compose exec backend npm run prisma:migrate:dev
```

---

## 🚀 Deployment Strategy

### Terraform & Branch Management

Since Terraform manages infrastructure, we need to ensure:

1. **Infrastructure changes** go through separate review
2. **Application code** can be deployed independently
3. **Database migrations** are handled carefully

### Deployment Script Updates

Update `scripts/deploy-to-production.sh` to:

```bash
#!/bin/bash
# Add branch checking
CURRENT_BRANCH=$(git branch --show-current)

if [ "$CURRENT_BRANCH" != "main" ]; then
  echo "⚠️  Warning: Not on main branch. Current: $CURRENT_BRANCH"
  read -p "Continue anyway? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

# ... rest of deployment script ...
```

---

## 📊 HIMS Development Phases

### Phase 1: Infrastructure (Week 1-2)
**Branch:** `hims/infrastructure/database-schema`

- Database schema extensions
- Shared HIMS services
- Base models and entities

### Phase 2: Patient Management (Week 3-6)
**Branch:** `hims/patient/core`

- Patient CRUD
- Patient search
- Patient profile
- Patient registration workflow

### Phase 3: Appointments (Week 7-10)
**Branch:** `hims/appointment/core`

- Appointment scheduling
- Calendar view
- Appointment status management
- Reminders

### Phase 4: EHR (Week 11-14)
**Branch:** `hims/ehr/core`

- Medical records
- Visit management
- Patient chart
- Document attachments

### Phase 5: Laboratory (Week 15-18)
**Branch:** `hims/lab/core`

- Lab orders
- Lab results
- Result verification
- Integration with appointments

### Phase 6: Pharmacy (Week 19-22)
**Branch:** `hims/pharmacy/core`

- Prescription management
- Dispensing workflow
- Inventory integration
- Medication history

---

## 🔐 Branch Protection Rules

### For `main` branch:
- ✅ Require pull request reviews (2 approvals)
- ✅ Require status checks to pass
- ✅ Require branches to be up to date
- ✅ No direct pushes

### For `develop` branch:
- ✅ Require pull request review (1 approval)
- ✅ Allow force pushes (for rebasing)

### For `hims/*` branches:
- ✅ Allow direct pushes
- ✅ Require PR to merge to develop

---

## 📝 Commit Message Convention

Use conventional commits:

```
feat(hims): add patient management module
fix(hims): resolve patient search bug
docs(hims): update patient API documentation
refactor(hims): improve patient service structure
test(hims): add patient service unit tests
chore(hims): update dependencies
```

---

## 🎯 Quick Start Commands

```bash
# Initialize repository
cd /home/bkg/parrot
git init
git add .
git commit -m "chore: initial commit"

# Create branches
git checkout -b develop
git checkout -b hims/infrastructure/database-schema
git checkout -b hims/patient/core
git checkout -b hims/appointment/core
git checkout -b hims/ehr/core
git checkout -b hims/lab/core
git checkout -b hims/pharmacy/core

# Set up remote (after creating GitHub repo)
git remote add origin https://github.com/your-org/parrot.git
git push -u origin main
git push -u origin develop
git push -u origin hims/infrastructure/database-schema
git push -u origin hims/patient/core
git push -u origin hims/appointment/core
git push -u origin hims/ehr/core
git push -u origin hims/lab/core
git push -u origin hims/pharmacy/core
```

---

## ✅ Next Steps

1. **Initialize Git Repository** - Run initialization commands above
2. **Create GitHub Repository** - Set up remote repository
3. **Set Up Branch Protection** - Configure branch rules on GitHub
4. **Start HIMS Development** - Begin with infrastructure branch
5. **Update Deployment Scripts** - Add branch checking to deployment

This structure allows you to:
- ✅ Develop HIMS features independently
- ✅ Test integration on develop branch
- ✅ Deploy to production from main branch
- ✅ Maintain clean git history
- ✅ Work with Docker and Terraform seamlessly

