/**
 * Enhanced Inventory Management Mockup Component
 * Premium animated inventory preview with modern design
 */

"use client";

import { useState, useEffect } from "react";
import { Package, AlertTriangle, CheckCircle, TrendingDown, MapPin, Hash } from "lucide-react";

interface Product {
  name: string;
  sku: string;
  stock: number;
  maxStock: number;
  location: string;
  status: "in-stock" | "low-stock" | "out-of-stock";
}

const products: Product[] = [
  { name: "Surgical Gloves - Medium", sku: "SG-MED-001", stock: 1250, maxStock: 1500, location: "Main Warehouse", status: "in-stock" },
  { name: "Paracetamol 500mg", sku: "PAR-500-TAB", stock: 45, maxStock: 500, location: "Pharmacy", status: "low-stock" },
  { name: "Disposable Syringes 5ml", sku: "DS-5ML-001", stock: 320, maxStock: 500, location: "Main Warehouse", status: "in-stock" },
  { name: "N95 Medical Masks", sku: "N95-MASK-001", stock: 12, maxStock: 200, location: "Clinic A", status: "low-stock" },
  { name: "Bandages - Box of 50", sku: "BAND-50-001", stock: 0, maxStock: 300, location: "Main Warehouse", status: "out-of-stock" },
];

export default function InventoryMockup() {
  const [isVisible, setIsVisible] = useState(false);
  const [visibleProducts, setVisibleProducts] = useState<number[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            products.forEach((_, index) => {
              setTimeout(() => {
                setVisibleProducts((prev) => [...prev, index]);
              }, index * 120);
            });
          }
        });
      },
      { threshold: 0.2 }
    );

    const element = document.getElementById("inventory-mockup");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "in-stock":
        return {
          color: "bg-primary",
          text: "text-primary",
          bg: "bg-primary/10",
          icon: CheckCircle,
          label: "In Stock"
        };
      case "low-stock":
        return {
          color: "bg-warning",
          text: "text-warning",
          bg: "bg-warning/10",
          icon: AlertTriangle,
          label: "Low Stock"
        };
      case "out-of-stock":
        return {
          color: "bg-destructive",
          text: "text-destructive",
          bg: "bg-destructive/10",
          icon: TrendingDown,
          label: "Out of Stock"
        };
      default:
        return {
          color: "bg-muted",
          text: "text-muted-foreground",
          bg: "bg-muted/10",
          icon: Package,
          label: "Unknown"
        };
    }
  };

  return (
    <div
      id="inventory-mockup"
      className={`relative rounded-2xl overflow-hidden bg-gradient-to-br from-card via-card to-muted/20 border border-border/60 shadow-2xl backdrop-blur-sm transition-all duration-700 ${
        isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
      }`}
    >
      {/* Header with gradient */}
      <div className="bg-gradient-to-r from-muted/40 via-muted/30 to-muted/20 border-b border-border/50 p-4 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <Package className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="text-foreground font-bold text-sm">Inventory Manager</h3>
              <p className="text-[10px] text-muted-foreground">Real-time stock monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
            <span className="text-primary text-[10px] font-semibold">Live</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-3 gap-2.5 lg:gap-3 mb-4">
          {[
            { label: "Total Items", value: "1,247", color: "text-foreground", bg: "from-primary/10 to-primary/5", icon: Package },
            { label: "In Stock", value: "1,189", color: "text-primary", bg: "from-primary/15 to-primary/5", icon: CheckCircle },
            { label: "Low Stock", value: "58", color: "text-warning", bg: "from-warning/15 to-warning/5", icon: AlertTriangle },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className={`bg-gradient-to-br ${stat.bg} rounded-xl p-2.5 lg:p-3 border border-border/40 hover:border-border/60 transition-all duration-300 cursor-pointer group`}
                style={{
                  animationDelay: `${index * 60}ms`,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? "translateY(0)" : "translateY(8px)",
                  transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
                }}
              >
                <div className="flex items-start justify-between mb-1.5">
                  <div className="text-muted-foreground text-[10px] font-medium">{stat.label}</div>
                  <Icon className={`w-3 h-3 ${stat.color} group-hover:scale-110 transition-transform`} />
                </div>
                <div className={`text-lg lg:text-xl font-bold ${stat.color}`}>
                  {stat.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Enhanced Product List */}
        <div className="space-y-2.5">
          {products.map((product, index) => {
            const config = getStatusConfig(product.status);
            const StatusIcon = config.icon;
            const isProductVisible = visibleProducts.includes(index);
            const stockPercentage = (product.stock / product.maxStock) * 100;

            return (
              <div
                key={index}
                className={`group relative bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-3 border border-border/50 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 cursor-pointer overflow-hidden`}
                style={{
                  animationDelay: `${index * 120}ms`,
                  opacity: isProductVisible ? 1 : 0,
                  transform: isProductVisible ? "translateX(0)" : "translateX(-12px)",
                  transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
                }}
              >
                {/* Hover glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                <div className="relative flex items-center gap-3">
                  {/* Product icon */}
                  <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300`}>
                    <Package className={`w-5 h-5 ${config.text}`} />
                  </div>

                  {/* Product details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2.5 mb-1.5">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-foreground font-semibold text-xs lg:text-sm truncate mb-0.5 group-hover:text-primary transition-colors">
                          {product.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Hash className="w-2.5 h-2.5" />
                            <span className="font-mono">{product.sku}</span>
                          </div>
                          <span className="text-muted-foreground/50">•</span>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            <span>{product.location}</span>
                          </div>
                        </div>
                      </div>

                      {/* Status badge */}
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${config.bg} shrink-0`}>
                        <StatusIcon className={`w-3 h-3 ${config.text}`} />
                        <span className={`text-[10px] font-semibold ${config.text}`}>{config.label}</span>
                      </div>
                    </div>

                    {/* Stock level bar */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-muted/50 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${config.color} transition-all duration-700 ease-out relative overflow-hidden`}
                          style={{
                            width: `${Math.min(stockPercentage, 100)}%`,
                            opacity: isProductVisible ? 1 : 0,
                          }}
                        >
                          {/* Animated shimmer */}
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1 shrink-0">
                        <span className={`text-sm lg:text-base font-bold ${config.text}`}>
                          {product.stock}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          / {product.maxStock}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Enhanced Footer */}
        <div
          className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.4s ease-out",
            transitionDelay: "600ms",
          }}
        >
          <span className="text-[10px] text-muted-foreground font-medium">
            Showing <span className="text-foreground font-semibold">5</span> of <span className="text-foreground font-semibold">1,247</span> products
          </span>
          <button className="group inline-flex items-center gap-1.5 text-[10px] font-semibold text-primary hover:text-primary/80 transition-colors">
            View All Inventory
            <svg className="w-3 h-3 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}