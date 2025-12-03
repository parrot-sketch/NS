# 🔄 Monorepo Conversion Guide

## Issue Found

Both `backend/` and `client/` have their own `.git` directories, making them separate git repositories. To create a unified monorepo, we need to remove these nested repositories.

## Solution

### Option 1: Remove Nested Repos (Recommended)

Convert to a true monorepo by removing nested git repositories:

```bash
cd /home/bkg/parrot

# Run the conversion script
./scripts/convert-to-monorepo.sh

# Or manually:
rm -rf backend/.git
rm -rf client/.git
rm -rf infra/.git  # if it exists
```

**Note:** This will lose the git history in those nested repos. If you need to preserve history, see Option 2.

### Option 2: Preserve History (Advanced)

If you want to preserve git history from nested repos:

```bash
cd /home/bkg/parrot

# Initialize root repo
git init

# Add backend as a subtree (preserves history)
cd backend
git remote add origin-backup .
cd ..
git subtree add --prefix=backend backend master --squash

# Add client as a subtree
cd client
git remote add origin-backup .
cd ..
git subtree add --prefix=client client master --squash
```

**Recommendation:** Use Option 1 if you don't need the old history, as it's simpler.

## After Conversion

Once nested repos are removed:

```bash
# Initialize root git (if not already done)
cd /home/bkg/parrot
git init

# Add all project files
git add backend/ client/ infra/ scripts/ *.md

# Initial commit
git commit -m "chore: initial commit - medical inventory & HIMS system (monorepo)"

# Set up branches
./scripts/setup-git-branches.sh
```

## Updated .gitignore

The `.gitignore` has been updated to:
- ✅ Include all markdown files in root directory
- ✅ Exclude unrelated projects
- ✅ Track backend/, client/, infra/, scripts/

## Verification

After conversion, verify structure:

```bash
# Check no nested .git directories exist
find backend client infra -name ".git" -type d

# Should return nothing (or only .git in root)
```

## Benefits

1. ✅ Single repository for entire system
2. ✅ Unified version control
3. ✅ Easier branch management for HIMS development
4. ✅ Atomic commits across backend/frontend/infra
5. ✅ Simpler deployment workflow

