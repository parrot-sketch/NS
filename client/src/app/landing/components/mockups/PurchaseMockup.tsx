/**
 * Purchase Order Mockup Component
 * Animated purchase workflow preview
 */

"use client";

import { useState, useEffect } from "react";
import { ShoppingCart, CheckCircle, Clock, Package, Truck } from "lucide-react";

interface PurchaseOrder {
  id: string;
  vendor: string;
  items: number;
  total: number;
  status: "pending" | "received" | "in-transit";
  date: string;
}

const orders: PurchaseOrder[] = [
  { id: "PO-2024-001", vendor: "MedSupply Co.", items: 12, total: 5420, status: "received", date: "Today" },
  { id: "PO-2024-002", vendor: "Health Equipment Ltd", items: 8, total: 3250, status: "in-transit", date: "2 days ago" },
  { id: "PO-2024-003", vendor: "Pharma Distributors", items: 15, total: 8750, status: "pending", date: "3 days ago" },
];

export default function PurchaseMockup() {
  const [isVisible, setIsVisible] = useState(false);
  const [visibleOrders, setVisibleOrders] = useState<number[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            orders.forEach((_, index) => {
              setTimeout(() => {
                setVisibleOrders((prev) => [...prev, index]);
              }, index * 150);
            });
          }
        });
      },
      { threshold: 0.2 }
    );

    const element = document.getElementById("purchase-mockup");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "received":
        return {
          icon: CheckCircle,
          color: "bg-primary",
          bgColor: "bg-primary/10",
          textColor: "text-primary",
        };
      case "in-transit":
        return {
          icon: Truck,
          color: "bg-info",
          bgColor: "bg-info/10",
          textColor: "text-info",
        };
      case "pending":
        return {
          icon: Clock,
          color: "bg-muted",
          bgColor: "bg-muted/50",
          textColor: "text-muted-foreground",
        };
      default:
        return {
          icon: Clock,
          color: "bg-muted",
          bgColor: "bg-muted/50",
          textColor: "text-muted-foreground",
        };
    }
  };

  return (
    <div
      id="purchase-mockup"
      className={`relative rounded-lg overflow-hidden bg-card border border-border shadow-sm transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Header */}
      <div className="bg-muted/30 border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-5 h-5 text-primary" />
          <h3 className="text-foreground font-semibold text-sm">Purchase Orders</h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Package className="w-4 h-4" />
          <span>3 Active Orders</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Total Value", value: "$17,420", color: "text-primary" },
            { label: "Pending", value: "1", color: "text-muted-foreground" },
          ].map((stat, index) => (
            <div
              key={index}
              className="bg-muted/30 rounded-lg p-3 border border-border"
              style={{
                animationDelay: `${index * 50}ms`,
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? "translateY(0)" : "translateY(4px)",
                transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
              }}
            >
              <div className="text-muted-foreground text-xs mb-1">{stat.label}</div>
              <div className={`text-base font-bold ${stat.color}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Orders List */}
        <div className="space-y-3">
          {orders.map((order, index) => {
            const config = getStatusConfig(order.status);
            const StatusIcon = config.icon;
            const isVisible = visibleOrders.includes(index);

            return (
              <div
                key={index}
                className="bg-muted/30 rounded-lg p-4 border border-border hover:border-primary/50 transition-colors duration-200 group"
                style={{
                  animationDelay: `${index * 150}ms`,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? "translateX(0)" : "translateX(-8px)",
                  transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
                }}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-foreground font-semibold text-sm">{order.id}</h4>
                      <div className={`px-2 py-0.5 rounded ${config.bgColor} flex items-center gap-1`}>
                        <StatusIcon className={`w-3 h-3 ${config.textColor}`} />
                        <span className={`text-xs font-medium ${config.textColor} capitalize`}>{order.status}</span>
                      </div>
                    </div>
                    <div className="text-muted-foreground text-xs">{order.vendor}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-foreground font-semibold text-sm">${order.total.toLocaleString()}</div>
                    <div className="text-muted-foreground text-xs">{order.date}</div>
                  </div>
                </div>

                {/* Progress Bar for Status */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${config.color} transition-all duration-500`}
                      style={{
                        width: order.status === "received" ? "100%" : order.status === "in-transit" ? "66%" : "33%",
                        opacity: isVisible ? 1 : 0,
                      }}
                    />
                  </div>
                  <div className="text-muted-foreground text-xs">{order.items} items</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Workflow Steps */}
        <div
          className="pt-4 border-t border-border flex items-center justify-between text-xs"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.3s ease-out",
            transitionDelay: "450ms",
          }}
        >
          {[
            { label: "Order", icon: ShoppingCart, active: true },
            { label: "Receive", icon: Package, active: true },
            { label: "Bill", icon: CheckCircle, active: false },
            { label: "Pay", icon: CheckCircle, active: false },
          ].map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={index} className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    step.active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted border border-border text-muted-foreground"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                </div>
                <span className={step.active ? "text-foreground" : "text-muted-foreground"}>{step.label}</span>
                {index < 3 && (
                  <div
                    className={`w-8 h-0.5 mx-1 ${
                      step.active ? "bg-primary" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
