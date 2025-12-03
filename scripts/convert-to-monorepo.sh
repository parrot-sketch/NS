#!/bin/bash

# Convert nested git repositories to monorepo
# This script removes nested .git directories and prepares for monorepo structure

set -e

echo "🔄 Converting to monorepo structure..."

cd /home/bkg/parrot

# Check if root git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing root git repository..."
    git init
fi

# Remove nested git repositories
if [ -d "backend/.git" ]; then
    echo "⚠️  Found git repository in backend/. Removing..."
    rm -rf backend/.git
    echo "✅ Removed backend/.git"
fi

if [ -d "client/.git" ]; then
    echo "⚠️  Found git repository in client/. Removing..."
    rm -rf client/.git
    echo "✅ Removed client/.git"
fi

if [ -d "infra/.git" ]; then
    echo "⚠️  Found git repository in infra/. Removing..."
    rm -rf infra/.git
    echo "✅ Removed infra/.git"
fi

echo ""
echo "✅ Conversion complete!"
echo ""
echo "📋 Next steps:"
echo "1. Review .gitignore to ensure it's correct"
echo "2. Add files: git add backend/ client/ infra/ scripts/ *.md"
echo "3. Initial commit: git commit -m 'chore: initial commit - medical inventory & HIMS system'"
echo "4. Run branch setup: ./scripts/setup-git-branches.sh"

