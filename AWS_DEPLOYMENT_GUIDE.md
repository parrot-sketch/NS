# 🚀 AWS Deployment Guide - Full Stack Docker

This guide covers all AWS deployment options for your medical inventory system, keeping everything containerized just like your local Docker setup.

## 📋 Current Architecture

Your system consists of:
- **Frontend**: Next.js (port 3000)
- **Backend**: NestJS API (port 3001, exposed as 3002)
- **PostgreSQL**: Database
- **Redis**: Cache/Session store

All services communicate via Docker network, just like locally.

---

## 🎯 Deployment Options

### Option 1: EC2 with Docker Compose ⭐ **RECOMMENDED FOR SIMPLICITY**

**Best for**: Quick deployment, cost-effective, identical to local setup

**Architecture**:
```
Internet → Domain → CloudFront/ALB → EC2 Instance
                                    ↓
                          Docker Compose Stack
                          - Frontend (3000)
                          - Backend (3001)
                          - PostgreSQL
                          - Redis
```

**Pros**:
- ✅ Identical to local Docker setup
- ✅ Single command deployment (`docker-compose up`)
- ✅ Cost-effective (~$30-50/month for t3.medium)
- ✅ Full control over environment
- ✅ Easy to debug and maintain
- ✅ Can use same docker-compose.yml with minimal changes

**Cons**:
- ❌ Single point of failure (mitigate with backups)
- ❌ Manual scaling (can add more instances later)
- ❌ You manage OS updates

**Estimated Cost**: $30-80/month

---

### Option 2: ECS Fargate (Serverless Containers) ⭐ **RECOMMENDED FOR SCALABILITY**

**Best for**: Auto-scaling, managed infrastructure, production-ready

**Architecture**:
```
Internet → Domain → ALB → ECS Fargate Tasks
                              ├─ Frontend Task
                              ├─ Backend Task
                              ├─ RDS PostgreSQL (managed)
                              └─ ElastiCache Redis (managed)
```

**Pros**:
- ✅ Auto-scaling based on load
- ✅ No server management
- ✅ High availability (multi-AZ)
- ✅ Managed database (RDS) and cache (ElastiCache)
- ✅ Pay only for what you use
- ✅ Easy to scale services independently

**Cons**:
- ❌ More complex setup initially
- ❌ Higher cost (~$100-200/month minimum)
- ❌ Need to separate services (can't use docker-compose directly)

**Estimated Cost**: $100-300/month

---

### Option 3: EKS (Kubernetes)

**Best for**: Complex microservices, advanced orchestration needs

**Pros**:
- ✅ Industry standard orchestration
- ✅ Advanced networking and service mesh
- ✅ Can run docker-compose via Kompose

**Cons**:
- ❌ Complex setup and management
- ❌ Higher cost (~$150+/month just for cluster)
- ❌ Steep learning curve
- ❌ Overkill for this use case

**Estimated Cost**: $150-400/month

---

## 🚀 Detailed Deployment: Option 1 - EC2 with Docker Compose

This is the **easiest** option and most similar to your local setup.

### Step 1: Launch EC2 Instance

1. **Go to AWS Console → EC2 → Launch Instance**
2. **Choose**:
   - **AMI**: Ubuntu 22.04 LTS
   - **Instance Type**: t3.medium (2 vCPU, 4GB RAM) or t3.large for production
   - **Storage**: 30GB gp3 SSD
   - **Security Group**: Create new with rules:
     - SSH (22) from your IP
     - HTTP (80) from anywhere
     - HTTPS (443) from anywhere
     - Custom TCP (3000) from anywhere (or just ALB)
     - Custom TCP (3001) from anywhere (or just ALB)

3. **Key Pair**: Create/download a new key pair
4. **Launch Instance**

### Step 2: Configure EC2 Instance

```bash
# SSH into your instance
ssh -i your-key.pem ubuntu@<EC2-IP>

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Add user to docker group
sudo usermod -aG docker ubuntu
newgrp docker

# Verify installation
docker --version
docker-compose --version
```

### Step 3: Deploy Application

```bash
# Clone your repository (or upload files)
git clone <your-repo-url>
cd parrot/backend

# Create production environment file
cat > .env << EOF
# Environment
NODE_ENV=production

# Database
POSTGRES_USER=medical_user
POSTGRES_PASSWORD=$(openssl rand -base64 32)
POSTGRES_DB=medical_inventory
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379
REDIS_PASSWORD=$(openssl rand -base64 32)

# Backend
PORT=3001
API_PREFIX=api
CORS_ORIGINS=https://yourdomain.com,http://yourdomain.com

# JWT Secrets (CHANGE THESE!)
JWT_SECRET=$(openssl rand -base64 64)
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=$(openssl rand -base64 64)
JWT_REFRESH_EXPIRES_IN=7d

# Frontend
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api
FRONTEND_PORT=3000

# Other
MFA_ISSUER=Medical Inventory System
LOG_LEVEL=info
THROTTLE_TTL=60
THROTTLE_LIMIT=100
EOF

# Start services with production config
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Check logs
docker-compose logs -f
```

### Step 4: Set Up Domain & SSL

#### Option A: Using Nginx Reverse Proxy (Recommended)

```bash
# Install Nginx
sudo apt install nginx -y

# Create Nginx config
sudo nano /etc/nginx/sites-available/medical-inventory
```

Add this configuration:

```nginx
# Frontend (yourdomain.com)
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Backend API (api.yourdomain.com)
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/medical-inventory /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Install Certbot for SSL
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com

# Auto-renewal is set up automatically
```

#### Option B: Using Application Load Balancer (ALB)

1. **Create Target Groups**:
   - Frontend: Port 3000
   - Backend: Port 3001

2. **Create ALB**:
   - Add listeners for HTTP (80) and HTTPS (443)
   - Attach SSL certificate (from ACM)
   - Route traffic:
     - `yourdomain.com` → Frontend target group
     - `api.yourdomain.com` → Backend target group

3. **Update Security Group**: Allow traffic from ALB security group

### Step 5: Update Frontend Environment

Update your `.env` file on EC2:

```bash
# In backend/.env
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api
CORS_ORIGINS=https://yourdomain.com
```

Then rebuild frontend:

```bash
cd /home/ubuntu/parrot/backend
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build frontend
```

---

## 🚀 Detailed Deployment: Option 2 - ECS Fargate

### Step 1: Create ECR Repositories

```bash
# Set variables
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

# Create repositories
aws ecr create-repository --repository-name medical-inventory-frontend --region $AWS_REGION
aws ecr create-repository --repository-name medical-inventory-backend --region $AWS_REGION
```

### Step 2: Build and Push Images

```bash
# Login to ECR
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

# Build and push backend
cd /home/bkg/parrot/backend
docker build -t medical-inventory-backend:latest --target production .
docker tag medical-inventory-backend:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/medical-inventory-backend:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/medical-inventory-backend:latest

# Build and push frontend
cd /home/bkg/parrot/client
docker build -t medical-inventory-frontend:latest --target runner --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api .
docker tag medical-inventory-frontend:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/medical-inventory-frontend:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/medical-inventory-frontend:latest
```

### Step 3: Create RDS PostgreSQL

```bash
aws rds create-db-instance \
  --db-instance-identifier medical-inventory-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 15.4 \
  --master-username postgres \
  --master-user-password <strong-password> \
  --allocated-storage 20 \
  --vpc-security-group-ids <security-group-id> \
  --db-subnet-group-name <subnet-group> \
  --backup-retention-period 7 \
  --storage-encrypted
```

### Step 4: Create ElastiCache Redis

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id medical-inventory-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1 \
  --security-group-ids <security-group-id>
```

### Step 5: Create Secrets in Secrets Manager

```bash
# Database URL
aws secretsmanager create-secret \
  --name medical-inventory/database-url \
  --secret-string "postgresql://postgres:password@rds-endpoint:5432/medical_inventory"

# JWT Secrets
aws secretsmanager create-secret \
  --name medical-inventory/jwt-secret \
  --secret-string "$(openssl rand -base64 64)"

aws secretsmanager create-secret \
  --name medical-inventory/jwt-refresh-secret \
  --secret-string "$(openssl rand -base64 64)"
```

### Step 6: Create ECS Task Definitions

Use the provided `aws/ecs-task-definition.json` as a template, or create via AWS Console.

### Step 7: Create ECS Cluster and Services

```bash
# Create cluster
aws ecs create-cluster --cluster-name medical-inventory-cluster

# Create services (via console or CLI)
# Frontend service on port 3000
# Backend service on port 3001
```

### Step 8: Set Up Application Load Balancer

1. Create ALB with SSL certificate
2. Create target groups for frontend and backend
3. Configure routing rules
4. Point your domain to ALB

---

## 🔧 Important Configuration Changes

### For EC2 Deployment:

1. **Update `docker-compose.prod.yml`**:
   ```yaml
   frontend:
     environment:
       NEXT_PUBLIC_API_BASE_URL: https://api.yourdomain.com/api
   ```

2. **Update backend CORS**:
   ```yaml
   backend:
     environment:
       CORS_ORIGINS: https://yourdomain.com
   ```

### For ECS Deployment:

1. **Frontend Task Definition**: Set `NEXT_PUBLIC_API_BASE_URL` environment variable
2. **Backend Task Definition**: Set `CORS_ORIGINS` to your domain
3. **Database URL**: Use RDS endpoint instead of `postgres` hostname
4. **Redis Host**: Use ElastiCache endpoint instead of `redis` hostname

---

## 📊 Cost Comparison

| Option | Monthly Cost | Setup Time | Maintenance |
|--------|-------------|------------|-------------|
| EC2 + Docker Compose | $30-80 | 1-2 hours | Low |
| ECS Fargate | $100-300 | 4-6 hours | Very Low |
| EKS | $150-400 | 8+ hours | Medium |

---

## 🎯 Recommendation

**For your use case (deploy as-is, like local Docker):**

👉 **Start with Option 1 (EC2 + Docker Compose)**

**Why?**
- Identical to your local setup
- Fastest to deploy
- Easiest to maintain
- Can migrate to ECS later if needed
- Cost-effective for initial deployment

**When to consider ECS Fargate:**
- Need auto-scaling
- Expecting high traffic
- Want managed databases
- Need multi-region deployment

---

## 🔐 Security Checklist

- [ ] Use strong passwords for database and Redis
- [ ] Store secrets in AWS Secrets Manager (ECS) or environment variables (EC2)
- [ ] Enable SSL/TLS (HTTPS)
- [ ] Configure security groups properly
- [ ] Use IAM roles (not access keys) for AWS services
- [ ] Enable database backups
- [ ] Set up CloudWatch monitoring
- [ ] Configure firewall rules
- [ ] Regular security updates

---

## 📝 Next Steps

1. **Choose your deployment option** (recommend EC2 for simplicity)
2. **Set up your domain** (Route 53 or your DNS provider)
3. **Deploy following the steps above**
4. **Test the deployment**
5. **Set up monitoring** (CloudWatch, health checks)
6. **Configure backups** (database snapshots, EBS snapshots)

---

## 🆘 Troubleshooting

### Frontend can't connect to backend
- Check `NEXT_PUBLIC_API_BASE_URL` is correct
- Verify CORS settings in backend
- Check security groups allow traffic

### Database connection issues
- Verify DATABASE_URL is correct
- Check security groups allow PostgreSQL port
- Ensure database is accessible from your VPC

### SSL certificate issues
- Ensure domain DNS points to your server/ALB
- Wait for DNS propagation (can take up to 48 hours)
- Verify certificate is issued before configuring HTTPS

---

**Need help?** Check the existing deployment docs in `/backend/aws/` directory.



