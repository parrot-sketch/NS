# 🏥 Medical Inventory Management System

Enterprise-grade inventory management solution for medical facilities and businesses.

## 📚 Documentation

### For Users
- **[USER_GUIDE.md](./USER_GUIDE.md)** - Complete user guide with workflows and user stories
- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Installation and setup instructions
- **[FEATURES_OVERVIEW.md](./FEATURES_OVERVIEW.md)** - Complete list of features and functionalities

### For Developers
- **[CORE_FUNCTIONALITY_STATUS.md](./CORE_FUNCTIONALITY_STATUS.md)** - Current implementation status
- **[SYSTEM_COMPLETENESS_AUDIT.md](./SYSTEM_COMPLETENESS_AUDIT.md)** - System audit and completeness report
- **[backend/README.md](./backend/README.md)** - Backend technical documentation
- **[client/README.md](./client/README.md)** - Frontend technical documentation

## 🚀 Quick Start

### Using Docker (Recommended)

```bash
# Start backend services
cd backend
docker-compose up -d

# Start frontend
cd ../client
npm install
npm run dev
```

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api
- API Docs: http://localhost:4000/api

### Manual Setup

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions.

## ✨ Key Features

### ✅ Implemented (Production Ready)

- **Authentication & Security**: JWT, RBAC, account lockout, rate limiting
- **Dashboard**: Real-time KPIs, trends, alerts, activities
- **Items Management**: Products, categories, brands, stock tracking
- **Inventory**: Stock levels, adjustments, low stock alerts
- **Purchases**: Vendors, orders, receives, bills, payments
- **Sales**: Customers, orders, invoices
- **Dispatch**: Order fulfillment, shipping, delivery tracking
- **Accounts**: Chart of accounts management
- **Users**: User management with roles and permissions

### 📊 System Statistics

- **150+ Features** implemented
- **8 Core Modules** fully functional
- **100% Integration** between frontend and backend
- **Real-time** stock tracking and updates
- **Enterprise-grade** security

## 📖 User Stories

### Common Workflows

1. **Add Product** → Items → New Item → Fill details → Save
2. **Record Purchase** → Vendors → Orders → Receives → Bills → Payments
3. **Process Sale** → Customers → Sales Orders → Invoices → Dispatch
4. **Adjust Stock** → Inventory → Adjustments → New Adjustment → Save

See [USER_GUIDE.md](./USER_GUIDE.md) for detailed user stories.

## 🏗️ Architecture

- **Frontend**: Next.js 15 (React) + TypeScript
- **Backend**: NestJS (Node.js) + TypeScript
- **Database**: PostgreSQL
- **Cache**: Redis
- **Authentication**: JWT with httpOnly cookies

## 📋 Module Status

| Module | Status | Features |
|--------|--------|----------|
| Authentication | ✅ Complete | 10+ features |
| Dashboard | ✅ Complete | 8+ features |
| Items/Products | ✅ Complete | 20+ features |
| Inventory | ✅ Complete | 10+ features |
| Purchases | ✅ Complete | 25+ features |
| Sales | ✅ Complete | 20+ features |
| Dispatch | ✅ Complete | 15+ features |
| Accounts | ✅ Complete | 5+ features |
| Users | ✅ Complete | 8+ features |

## 🔄 Stock Management

Stock automatically updates when:
- ✅ **Purchase Receive** → Stock increases
- ✅ **Dispatch** → Stock decreases
- ✅ **Inventory Adjustment** → Stock adjusts

## 🎯 Getting Started

1. **Setup System**: Follow [SETUP_GUIDE.md](./SETUP_GUIDE.md)
2. **Read User Guide**: See [USER_GUIDE.md](./USER_GUIDE.md)
3. **Explore Features**: Check [FEATURES_OVERVIEW.md](./FEATURES_OVERVIEW.md)
4. **Start Using**: Log in and follow setup wizards

## 📞 Support

- **User Guide**: [USER_GUIDE.md](./USER_GUIDE.md)
- **API Documentation**: http://localhost:4000/api
- **Troubleshooting**: See [SETUP_GUIDE.md](./SETUP_GUIDE.md#troubleshooting)

## 🎉 System Ready!

The system is **production-ready** for core inventory management operations.

**Happy Managing! 🚀**

