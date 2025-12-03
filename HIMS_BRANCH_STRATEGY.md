# 🌿 HIMS Development Branch Strategy

## Branch Naming Convention

```
hims/{feature}/{description}
```

Examples:
- `hims/patient/patient-management`
- `hims/appointment/scheduling-system`
- `hims/ehr/medical-records`
- `hims/lab/laboratory-system`
- `hims/pharmacy/prescription-management`

## Branch Structure

### Main Branches
- `main` - Production-ready code (current inventory system)
- `develop` - Integration branch for HIMS features (create if doesn't exist)

### Feature Branches
- `hims/patient/core` - Patient management core functionality
- `hims/appointment/core` - Appointment scheduling core
- `hims/ehr/core` - Electronic Health Records core
- `hims/lab/core` - Laboratory Information System core
- `hims/pharmacy/core` - Pharmacy management core
- `hims/billing/integration` - Hospital billing integration

### Infrastructure Branches
- `hims/infrastructure/database-schema` - Database schema extensions
- `hims/infrastructure/shared-services` - Shared HIMS services

## Workflow

### 1. Create Feature Branch
```bash
# From main branch
git checkout main
git pull origin main
git checkout -b hims/patient/core
```

### 2. Development Workflow
```bash
# Work on feature branch
git add .
git commit -m "feat(hims): add patient management module"
git push origin hims/patient/core
```

### 3. Integration Testing
```bash
# Merge to develop for integration testing
git checkout develop
git merge hims/patient/core
# Test integration
```

### 4. Production Merge
```bash
# When ready for production
git checkout main
git merge develop
# Deploy
```

## Branch Protection Rules

### For `main` branch:
- ✅ Require pull request reviews
- ✅ Require status checks to pass
- ✅ Require branches to be up to date
- ✅ No direct pushes (except hotfixes)

### For `develop` branch:
- ✅ Require pull request reviews
- ✅ Allow force pushes (for rebasing)

## Merge Strategy

### Feature → Develop
- Use **merge commits** for feature branches
- Allows clear history of feature additions

### Develop → Main
- Use **squash and merge** for cleaner history
- Or use **merge commits** if you want full history

## Current Branch Setup

We'll create:
1. `develop` - Integration branch
2. `hims/infrastructure/database-schema` - Schema extensions
3. `hims/patient/core` - Patient management
4. `hims/appointment/core` - Appointment scheduling
5. `hims/ehr/core` - EHR system
6. `hims/lab/core` - Laboratory system
7. `hims/pharmacy/core` - Pharmacy management

