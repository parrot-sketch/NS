/**
 * Features Section Component
 * Grid of key features with icons and descriptions
 */

"use client";

import {
  Activity,
  BarChart3,
  Calendar,
  LayoutGrid,
  Package,
  Shield,
  ShoppingCart,
  Smartphone,
  Warehouse,
} from "lucide-react";

// Background pattern using SVG data URL for features section
const featuresPattern = `data:image/svg+xml,%3csvg width='80' height='80' xmlns='http://www.w3.org/2000/svg'%3e%3cg fill='none' fill-rule='evenodd'%3e%3cg fill='%235f0f40' fill-opacity='0.02'%3e%3ccircle cx='10' cy='10' r='1'/%3e%3ccircle cx='40' cy='40' r='1.5'/%3e%3ccircle cx='70' cy='70' r='1'/%3e%3ccircle cx='20' cy='60' r='1.25'/%3e%3ccircle cx='60' cy='20' r='1'/%3e%3c/g%3e%3c/g%3e%3c/svg%3e`;

const featureFavorites = [
  {
    icon: Warehouse,
    eyebrow: "Inventory Management",
    title: "Real-Time Multi-Location Tracking",
    description: "Monitor stock levels across warehouses, departments, and rooms with live synchronization. Track available vs reserved quantities with location-specific inventory views.",
  },
  {
    icon: Package,
    eyebrow: "Batch & Lot Control",
    title: "FEFO Expiry Management",
    description: "Automatic First Expiry First Out (FEFO) logic ensures expired lots are blocked. Track manufacturer lot numbers, expiry dates, and serial numbers for complete traceability.",
  },
  {
    icon: ShoppingCart,
    eyebrow: "Purchase Management",
    title: "Complete Purchase Workflow",
    description: "Create purchase orders, manage vendor relationships, receive goods with quality inspection, and track bills and payments—all integrated with inventory updates.",
  },
  {
    icon: Activity,
    eyebrow: "Smart Monitoring",
    title: "Automated Alerts & Notifications",
    description: "Get instant alerts for low stock, expiring items, temperature excursions, and unusual consumption patterns. Configurable thresholds for proactive management.",
  },
  {
    icon: Shield,
    eyebrow: "Compliance & Security",
    title: "HIPAA-Compliant Audit Trail",
    description: "Every action is logged with timestamps, user attribution, and full change history. Export-ready audit logs for regulatory compliance and internal reviews.",
  },
  {
    icon: BarChart3,
    eyebrow: "Analytics & Reporting",
    title: "Executive Dashboards & Reports",
    description: "Real-time KPIs, inventory valuation reports, stock movement analysis, and custom reports. Financial dashboards with cost tracking and profit margins.",
  },
  {
    icon: Calendar,
    eyebrow: "Operations",
    title: "Stock Transfers & Adjustments",
    description: "Seamless inter-location transfers, manual stock adjustments, cycle counting, and physical inventory audits. Complete transaction history for reconciliation.",
  },
  {
    icon: LayoutGrid,
    eyebrow: "Product Management",
    title: "Comprehensive Product Catalog",
    description: "Manage products with categories, variants, barcodes, storage requirements, regulatory information, and supplier details. Bulk import/export capabilities.",
  },
];

export default function Features() {
  return (
    <section id="features" className="relative bg-background px-4 py-20 sm:py-24 lg:py-28"
             style={{backgroundImage: `url("${featuresPattern}")`,
                     backgroundSize: '80px 80px',
                     backgroundPosition: '0 0',
                     backgroundRepeat: 'repeat'}}>
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-16 space-y-4 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm">
            <LayoutGrid className="h-3.5 w-3.5 text-primary dark:text-accent" />
            Unified platform
          </p>
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl max-w-4xl mx-auto leading-tight">
            Enterprise-grade features built for medical facilities.
          </h2>
          <p className="text-base text-muted-foreground sm:text-lg max-w-2xl mx-auto">
            From real-time inventory tracking to automated compliance workflows, every feature is designed to reduce manual work and ensure accuracy.
          </p>
        </div>

        {/* Features Grid - Modern 2x4 layout on desktop */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featureFavorites.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group relative rounded-2xl border border-border/60 bg-card/80 p-6 shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
              >
                {/* Icon with background */}
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-xl bg-primary/10 dark:bg-accent/20 p-2.5 group-hover:bg-primary/20 dark:group-hover:bg-accent/30 transition-colors border border-primary/20 dark:border-accent/40 shadow-sm">
                    <Icon className="h-5 w-5 text-primary dark:text-accent" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {feature.eyebrow}
                  </span>
                </div>
                
                {/* Content */}
                <h3 className="text-lg font-bold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
