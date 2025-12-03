#!/bin/bash

# Git Branch Setup Script for HIMS Development
# Run this script from the parrot root directory

set -e

echo "🌿 Setting up Git branches for HIMS development..."

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing git repository..."
    git init
    
    # Create .gitignore if it doesn't exist
    if [ ! -f ".gitignore" ]; then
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
        echo "✅ Created .gitignore (excluding unrelated projects)"
    fi
    
    # Initial commit
    echo "📝 Creating initial commit..."
    git add .
    git commit -m "chore: initial commit - inventory management system" || echo "⚠️  No changes to commit"
fi

# Check current branch
CURRENT_BRANCH=$(git branch --show-current 2>/dev/null || echo "main")

# Create main branch if it doesn't exist
if ! git show-ref --verify --quiet refs/heads/main; then
    git checkout -b main 2>/dev/null || git checkout main
    echo "✅ Created/switched to main branch"
fi

# Create develop branch
if ! git show-ref --verify --quiet refs/heads/develop; then
    git checkout -b develop
    echo "✅ Created develop branch"
else
    git checkout develop
    echo "✅ Switched to develop branch"
fi

# Create HIMS feature branches
BRANCHES=(
    "hims/infrastructure/database-schema"
    "hims/patient/core"
    "hims/appointment/core"
    "hims/ehr/core"
    "hims/lab/core"
    "hims/pharmacy/core"
    "hims/billing/integration"
)

for branch in "${BRANCHES[@]}"; do
    if ! git show-ref --verify --quiet refs/heads/"$branch"; then
        git checkout -b "$branch"
        echo "✅ Created branch: $branch"
        git checkout develop
    else
        echo "ℹ️  Branch already exists: $branch"
    fi
done

# Return to develop branch
git checkout develop

echo ""
echo "✅ Branch setup complete!"
echo ""
echo "📋 Available branches:"
git branch -a
echo ""
echo "🎯 Next steps:"
echo "1. Review branches: git branch -a"
echo "2. Switch to feature branch: git checkout hims/patient/core"
echo "3. Start development on your chosen branch"
echo "4. When ready, push branches: git push -u origin <branch-name>"
echo ""
echo "📚 See GIT_SETUP_AND_BRANCH_STRATEGY.md for detailed workflow"

