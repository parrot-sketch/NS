# 🔧 Fix Git Setup - Remove Nested Repositories

## Problem

Both `backend/` and `client/` have their own `.git` directories, preventing them from being added to the root repository.

## Solution: Convert to Monorepo

### Step 1: Remove Nested Git Repositories

```bash
cd /home/bkg/parrot

# Remove nested .git directories
rm -rf backend/.git
rm -rf client/.git

# Verify they're gone
find backend client -name ".git" -type d
# Should return nothing
```

**⚠️ Warning:** This will remove git history from those folders. If you need to preserve history, see the advanced option below.

### Step 2: Initialize Root Git Repository

```bash
cd /home/bkg/parrot

# Initialize git (if not already done)
git init

# Verify .gitignore is correct
cat .gitignore | grep -A 5 "markdown"
```

### Step 3: Add Files

```bash
# Add project folders and documentation
git add backend/ client/ infra/ scripts/ *.md

# Check what will be committed
git status
```

### Step 4: Initial Commit

```bash
git commit -m "chore: initial commit - medical inventory & HIMS system (monorepo)"
```

### Step 5: Set Up Branches

```bash
./scripts/setup-git-branches.sh
```

## Alternative: Preserve History (Advanced)

If you want to preserve git history from nested repos:

```bash
cd /home/bkg/parrot

# Initialize root repo
git init

# Create a backup of backend history
cd backend
git bundle create ../backend-history.bundle --all
cd ..

# Remove nested repo
rm -rf backend/.git

# Add backend files
git add backend/

# Commit with note about history
git commit -m "chore: add backend (history preserved in backend-history.bundle)"
```

## Quick Fix Script

Run the conversion script:

```bash
cd /home/bkg/parrot
./scripts/convert-to-monorepo.sh
```

Then proceed with git add and commit.

## Verification

After setup, verify:

```bash
# Check repository structure
git ls-files | head -20

# Should see files from backend/, client/, infra/, scripts/, and *.md files
```

