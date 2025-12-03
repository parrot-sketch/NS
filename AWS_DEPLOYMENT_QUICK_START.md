# 🚀 AWS Deployment Quick Start

## TL;DR - Fastest Path to Production

**Recommended**: EC2 + Docker Compose (identical to local setup)

---

## ⚡ Quick Deployment (30 minutes)

### 1. Launch EC2 Instance (5 min)

- **AMI**: Ubuntu 22.04 LTS
- **Type**: t3.medium (2 vCPU, 4GB RAM)
- **Storage**: 30GB
- **Security Group**: 
  - SSH (22) from your IP
  - HTTP (80) from anywhere
  - HTTPS (443) from anywhere

### 2. SSH and Install Docker (5 min)

```bash
ssh -i your-key.pem ubuntu@<EC2-IP>

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh
sudo usermod -aG docker ubuntu
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 3. Deploy Application (10 min)

```bash
# Clone or upload your code
git clone <your-repo> && cd parrot/backend

# Run deployment script
./scripts/deploy-ec2.sh

# OR manually:
# Create .env file (see full guide)
# docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 4. Set Up Domain & SSL (10 min)

```bash
# Install Nginx
sudo apt install nginx certbot python3-certbot-nginx -y

# Copy nginx config
sudo cp nginx/medical-inventory.conf /etc/nginx/sites-available/medical-inventory
sudo nano /etc/nginx/sites-available/medical-inventory  # Update domain names

# Enable site
sudo ln -s /etc/nginx/sites-available/medical-inventory /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com
```

### 5. Update Environment Variables

```bash
# Update .env file
nano .env
# Change:
# - CORS_ORIGINS=https://yourdomain.com
# - NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api

# Restart services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml restart
```

**Done!** Your app is live at `https://yourdomain.com`

---

## 📊 Deployment Options Comparison

| Option | Time | Cost/Month | Complexity | Best For |
|--------|------|------------|------------|----------|
| **EC2 + Docker Compose** | 30 min | $30-80 | ⭐ Easy | **Start here** |
| ECS Fargate | 2-4 hours | $100-300 | ⭐⭐ Medium | Auto-scaling needed |
| EKS | 4+ hours | $150-400 | ⭐⭐⭐ Hard | Complex microservices |

---

## 🎯 Which Option Should I Choose?

### Choose EC2 + Docker Compose if:
- ✅ You want the same setup as local
- ✅ You want to deploy quickly
- ✅ You're okay with manual scaling
- ✅ You want to minimize costs
- ✅ You want full control

### Choose ECS Fargate if:
- ✅ You need auto-scaling
- ✅ You want managed infrastructure
- ✅ You expect high traffic
- ✅ You want multi-AZ high availability
- ✅ You're okay with higher cost

### Choose EKS if:
- ✅ You have complex microservices
- ✅ You need advanced orchestration
- ✅ You have a DevOps team
- ✅ You need service mesh

---

## 💰 Cost Breakdown (EC2 Option)

- **EC2 t3.medium**: ~$30/month
- **EBS Storage (30GB)**: ~$3/month
- **Data Transfer**: ~$5-10/month
- **Domain**: ~$10-15/year
- **SSL Certificate**: Free (Let's Encrypt)

**Total**: ~$40-50/month

---

## 🔧 Common Commands

```bash
# View logs
docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f

# Restart services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml restart

# Stop services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down

# Update and redeploy
git pull
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

# Check service status
docker-compose -f docker-compose.yml -f docker-compose.prod.yml ps

# Access database
docker-compose exec postgres psql -U medical_user -d medical_inventory
```

---

## 🆘 Troubleshooting

### Services won't start
```bash
# Check logs
docker-compose logs

# Check Docker
docker ps -a
docker-compose ps
```

### Frontend can't reach backend
- Verify `NEXT_PUBLIC_API_BASE_URL` in `.env`
- Check CORS settings in backend
- Verify both services are running

### SSL certificate issues
- Ensure DNS points to your server
- Wait for DNS propagation (up to 48 hours)
- Check Nginx config: `sudo nginx -t`

---

## 📚 Full Documentation

For detailed instructions, see:
- **Full Guide**: `/AWS_DEPLOYMENT_GUIDE.md`
- **Backend Docs**: `/backend/aws/deployment-guide.md`

---

## ✅ Post-Deployment Checklist

- [ ] All services running (`docker-compose ps`)
- [ ] Frontend accessible via domain
- [ ] Backend API accessible via subdomain
- [ ] SSL certificate installed and working
- [ ] Database migrations completed
- [ ] Health checks passing
- [ ] Environment variables configured
- [ ] Backups configured (database snapshots)
- [ ] Monitoring set up (CloudWatch)
- [ ] Security groups configured correctly

---

**Ready to deploy?** Start with the Quick Deployment steps above! 🚀



