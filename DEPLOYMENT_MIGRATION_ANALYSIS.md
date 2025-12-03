# Deployment & Migration Analysis
## Production Database Migration Flow

### Current Deployment Flow

```
1. deploy-to-production.sh
   ├─ Builds Docker images
   ├─ Pushes to ECR
   ├─ Updates Terraform variables (image tags)
   └─ Applies Terraform changes
       └─ ECS service updates with new image
           └─ New container starts
               └─ docker-entrypoint.sh runs
                   └─ ❌ PROBLEM: PRISMA_DB_PUSH_ON_START=true
                       └─ Runs `prisma db push` (NOT migrations!)
```

### Critical Issue Identified

**Current State**: Migrations are NOT running in production!

**Root Cause**: 
- Line 499 in `infra/terraform/environments/dev/main.tf`:
  ```terraform
  PRISMA_DB_PUSH_ON_START = "true" # dev-only: sync RDS schema with current Prisma schema
  ```

**What This Means**:
- `docker-entrypoint.sh` checks this env var (line 28)
- If `true`, it runs `prisma db push --accept-data-loss` instead of `prisma migrate deploy`
- `db push` is **NOT for production** - it's a development tool that:
  - ❌ Doesn't track migration history
  - ❌ Can cause data loss (`--accept-data-loss`)
  - ❌ Not idempotent
  - ❌ Doesn't create migration files
  - ❌ Can't be rolled back

**Expected Behavior**:
- Should run `prisma migrate deploy` (line 37 in docker-entrypoint.sh)
- This applies pending migrations from `prisma/migrations/` folder
- Idempotent and safe for production

---

## Current Migration Flow Analysis

### docker-entrypoint.sh Behavior

```bash
# Line 28-33: Dev-only db push (if enabled)
if [ "${PRISMA_DB_PUSH_ON_START}" = "true" ]; then
  npx prisma db push --accept-data-loss  # ❌ DANGEROUS in production
fi

# Line 36-40: Production migrations (should run)
echo "🔄 Running database migrations..."
npx prisma migrate deploy || {
  echo "⚠️  Migration failed, but continuing..."
}
```

**Problem**: If `PRISMA_DB_PUSH_ON_START=true`, the script continues but `db push` runs first, which may interfere.

### Terraform Configuration

**Current** (`infra/terraform/environments/dev/main.tf:499`):
```terraform
PRISMA_DB_PUSH_ON_START = "true" # dev-only: sync RDS schema with current Prisma schema
```

**Should Be**:
```terraform
PRISMA_DB_PUSH_ON_START = "false" # Production: use migrations, not db push
```

---

## Migration Execution in Production

### How Migrations Should Work

1. **Local Development**:
   ```bash
   cd backend
   npx prisma migrate dev --name add_inventory_costing_fields
   ```
   - Creates migration file in `prisma/migrations/`
   - Applies to local database
   - Generates Prisma Client

2. **Commit Migration**:
   - Migration file is committed to git
   - Example: `prisma/migrations/20241123_add_inventory_costing/migration.sql`

3. **Deployment**:
   ```bash
   ./scripts/deploy-to-production.sh
   ```
   - Builds Docker image (includes migration files)
   - Pushes to ECR
   - Terraform updates ECS service
   - New container starts

4. **Container Startup**:
   - `docker-entrypoint.sh` runs
   - `npx prisma migrate deploy` executes
   - Applies pending migrations to production database
   - ✅ Safe, idempotent, tracked

### Current Problem

**What's Actually Happening**:
1. Migration file created locally ✅
2. Committed to git ✅
3. Docker image built with migration ✅
4. Deployed to ECS ✅
5. Container starts ✅
6. **`PRISMA_DB_PUSH_ON_START=true`** ❌
7. Runs `db push` instead of `migrate deploy` ❌
8. Migration file is ignored ❌

---

## Required Fixes

### 1. Fix Terraform Configuration

**File**: `infra/terraform/environments/dev/main.tf`

**Change**:
```terraform
# BEFORE (WRONG)
PRISMA_DB_PUSH_ON_START = "true" # dev-only: sync RDS schema with current Prisma schema

# AFTER (CORRECT)
PRISMA_DB_PUSH_ON_START = "false" # Production: use proper migrations
```

### 2. Verify docker-entrypoint.sh Logic

The entrypoint should:
- ✅ Check `PRISMA_DB_PUSH_ON_START` (for dev only)
- ✅ Always run `prisma migrate deploy` in production
- ✅ Not run `db push` if migrations exist

**Current Logic Issue**: If `PRISMA_DB_PUSH_ON_START=true`, it runs `db push` which may conflict with migrations.

**Recommended Fix**: Make `db push` and `migrate deploy` mutually exclusive.

### 3. Create Migration for Costing Fields

Before deploying, we need to create the migration:

```bash
cd backend
npx prisma migrate dev --name add_inventory_costing_fields
```

This will:
- Create migration SQL file
- Apply to local database
- Be included in Docker image
- Be applied to production on next deploy

---

## Recommended Deployment Process

### Step 1: Create Migration Locally
```bash
cd backend
npx prisma migrate dev --name add_inventory_costing_fields
git add prisma/migrations/
git commit -m "feat: add inventory costing fields"
```

### Step 2: Fix Terraform Configuration
```bash
# Edit infra/terraform/environments/dev/main.tf
# Change PRISMA_DB_PUSH_ON_START to "false"
```

### Step 3: Deploy
```bash
./scripts/deploy-to-production.sh
```

### Step 4: Verify Migration
```bash
# Check CloudWatch logs for migration output
aws logs tail /aws/ecs/parrot-dev-backend --follow --region us-east-1

# Or use ECS Exec (if enabled)
./backend/scripts/run-migrations-ecs.sh
```

---

## Migration Safety Checklist

- [ ] Migration file created and tested locally
- [ ] Migration is backward compatible (if possible)
- [ ] `PRISMA_DB_PUSH_ON_START = "false"` in Terraform
- [ ] Database backup taken (if critical data)
- [ ] Migration tested in staging (if available)
- [ ] Rollback plan prepared
- [ ] CloudWatch logs monitored during deployment

---

## Answer to Your Question

**Q: Will running the deployment script run migrations to the production database?**

**A: Currently NO** - but it SHOULD.

**Current State**:
- ❌ `PRISMA_DB_PUSH_ON_START = "true"` prevents proper migrations
- ❌ Uses `prisma db push` instead of `prisma migrate deploy`
- ❌ Migration files are ignored

**After Fix**:
- ✅ `PRISMA_DB_PUSH_ON_START = "false"`
- ✅ `docker-entrypoint.sh` runs `prisma migrate deploy`
- ✅ Migration files from `prisma/migrations/` are applied
- ✅ Migrations run automatically on container start

**How It Works**:
1. Deployment script builds image (includes migration files)
2. Terraform updates ECS service
3. New container starts
4. `docker-entrypoint.sh` runs `npx prisma migrate deploy`
5. Pending migrations are applied to production database
6. Application starts

---

## Immediate Actions Required

1. **Fix Terraform**: Change `PRISMA_DB_PUSH_ON_START` to `"false"`
2. **Create Migration**: Run `npx prisma migrate dev` for costing fields
3. **Test Locally**: Verify migration works
4. **Deploy**: Run deployment script
5. **Monitor**: Check CloudWatch logs for migration success












