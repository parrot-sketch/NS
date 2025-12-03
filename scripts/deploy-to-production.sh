#!/bin/bash
#
# Deploy Frontend and Backend to Production
# Builds Docker images, pushes to ECR, and updates ECS services
#

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
AWS_REGION="us-east-1"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text 2>/dev/null || echo "")
ECR_BACKEND_REPO="parrot-backend"
ECR_FRONTEND_REPO="parrot-frontend"
TERRAFORM_DIR="infra/terraform/environments/dev"

# Generate timestamp for image tags
TIMESTAMP=$(date +%Y%m%d%H%M%S)
BACKEND_TAG="${TIMESTAMP}"
FRONTEND_TAG="${TIMESTAMP}"

echo -e "${GREEN}🚀 Starting Production Deployment${NC}"
echo "=========================================="
echo "Timestamp: ${TIMESTAMP}"
echo "AWS Account: ${AWS_ACCOUNT_ID}"
echo "Region: ${AWS_REGION}"
echo ""

# Check AWS credentials
if [ -z "$AWS_ACCOUNT_ID" ]; then
    echo -e "${RED}❌ Error: AWS credentials not configured${NC}"
    exit 1
fi

# ECR URLs
ECR_BACKEND_URL="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_BACKEND_REPO}"
ECR_FRONTEND_URL="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_FRONTEND_REPO}"

# Login to ECR
echo -e "${YELLOW}📦 Logging into ECR...${NC}"
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com

# Build and push Backend
echo ""
echo -e "${YELLOW}🔨 Building Backend Docker image...${NC}"
cd backend
docker build --target production -t ${ECR_BACKEND_REPO}:${BACKEND_TAG} .
docker tag ${ECR_BACKEND_REPO}:${BACKEND_TAG} ${ECR_BACKEND_URL}:${BACKEND_TAG}
docker tag ${ECR_BACKEND_REPO}:${BACKEND_TAG} ${ECR_BACKEND_URL}:latest

echo -e "${YELLOW}📤 Pushing Backend image to ECR...${NC}"
docker push ${ECR_BACKEND_URL}:${BACKEND_TAG}
docker push ${ECR_BACKEND_URL}:latest
cd ..

# Build and push Frontend
echo ""
echo -e "${YELLOW}🔨 Building Frontend Docker image...${NC}"
cd client

# Get the API URL from Terraform variables (defaults to bkgstock.com/api)
API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-https://bkgstock.com/api}"
AUTH_ONLY_MODE="${NEXT_PUBLIC_AUTH_ONLY_MODE:-false}"

echo -e "${YELLOW}   Using API URL: ${API_BASE_URL}${NC}"
echo -e "${YELLOW}   Auth-only mode: ${AUTH_ONLY_MODE}${NC}"
docker build \
  --target runner \
  --build-arg NEXT_PUBLIC_API_BASE_URL="${API_BASE_URL}" \
  --build-arg NEXT_PUBLIC_AUTH_ONLY_MODE="${AUTH_ONLY_MODE}" \
  -t ${ECR_FRONTEND_REPO}:${FRONTEND_TAG} .

docker tag ${ECR_FRONTEND_REPO}:${FRONTEND_TAG} ${ECR_FRONTEND_URL}:${FRONTEND_TAG}
docker tag ${ECR_FRONTEND_REPO}:${FRONTEND_TAG} ${ECR_FRONTEND_URL}:latest

echo -e "${YELLOW}📤 Pushing Frontend image to ECR...${NC}"
docker push ${ECR_FRONTEND_URL}:${FRONTEND_TAG}
docker push ${ECR_FRONTEND_URL}:latest
cd ..

# Update Terraform variables
echo ""
echo -e "${YELLOW}📝 Updating Terraform configuration...${NC}"
cd ${TERRAFORM_DIR}
sed -i.bak "s/backend_image_tag.*=.*\".*\"/backend_image_tag   = \"${BACKEND_TAG}\"/" terraform.tfvars
sed -i.bak "s/frontend_image_tag.*=.*\".*\"/frontend_image_tag  = \"${FRONTEND_TAG}\"/" terraform.tfvars
rm -f terraform.tfvars.bak

# Apply Terraform changes
echo ""
echo -e "${YELLOW}🏗️  Applying Terraform changes...${NC}"
terraform init -upgrade
terraform plan -out=tfplan
echo ""
read -p "Do you want to apply these changes? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    terraform apply tfplan
    rm -f tfplan
    echo -e "${GREEN}✅ Terraform changes applied successfully!${NC}"
else
    echo -e "${YELLOW}⚠️  Terraform changes not applied. You can apply them later with:${NC}"
    echo "   cd ${TERRAFORM_DIR} && terraform apply tfplan"
fi

cd ../../..

# Summary
echo ""
echo -e "${GREEN}✅ Deployment Complete!${NC}"
echo "=========================================="
echo "Backend Image: ${ECR_BACKEND_URL}:${BACKEND_TAG}"
echo "Frontend Image: ${ECR_FRONTEND_URL}:${FRONTEND_TAG}"
echo ""
echo "ECS services will automatically update with the new images."
echo "Monitor deployment status:"
echo "  aws ecs describe-services --cluster parrot-dev-backend --services parrot-dev-backend --region ${AWS_REGION}"
echo "  aws ecs describe-services --cluster parrot-dev-frontend --services parrot-dev-frontend --region ${AWS_REGION}"

