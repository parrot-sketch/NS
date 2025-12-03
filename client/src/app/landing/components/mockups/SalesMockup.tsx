/**
 * Sales Order Mockup Component
 * Animated sales workflow preview
 */

"use client";

import { useState, useEffect } from "react";
import { TrendingUp, CheckCircle, Clock, FileText, Truck } from "lucide-react";

interface SalesOrder {
  id: string;
  customer: string;
  items: number;
  total: number;
  status: "confirmed" | "invoiced" | "dispatched";
  date: string;
}

const orders: SalesOrder[] = [
  { id: "SO-2024-045", customer: "City General Hospital", items: 25, total: 12450, status: "dispatched", date: "Today" },
  { id: "SO-2024-046", customer: "Regional Clinic", items: 12, total: 3250, status: "invoiced", date: "1 day ago" },
  { id: "SO-2024-047", customer: "Community Pharmacy", items: 8, total: 1890, status: "confirmed", date: "2 days ago" },
];

export default function SalesMockup() {
  const [isVisible, setIsVisible] = useState(false);
  const [visibleOrders, setVisibleOrders] = useState<number[]>([]);
  const [animatedRevenue, setAnimatedRevenue] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            // Subtle revenue counter
            animateRevenue(0, 17590, 1500);
            // Stagger order appearance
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

    const element = document.getElementById("sales-mockup");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  const animateRevenue = (start: number, end: number, duration: number) => {
    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      const current = Math.floor(start + (end - start) * eased);
      setAnimatedRevenue(current);
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "dispatched":
        return {
          icon: Truck,
          color: "bg-primary",
          bgColor: "bg-primary/10",
          textColor: "text-primary",
        };
      case "invoiced":
        return {
          icon: FileText,
          color: "bg-info",
          bgColor: "bg-info/10",
          textColor: "text-info",
        };
      case "confirmed":
        return {
          icon: CheckCircle,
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
      id="sales-mockup"
      className={`relative rounded-lg overflow-hidden bg-card border border-border shadow-sm transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Header */}
      <div className="bg-muted/30 border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-foreground font-semibold text-sm">Sales Orders</h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-2 h-2 rounded-full bg-primary"></div>
          <span>Live</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Revenue Summary */}
        <div
          className="bg-primary/10 rounded-lg p-4 border border-primary/20"
          style={{
            opacity: isVisible ? 1 : 0,
            transform: isVisible ? "translateY(0)" : "translateY(4px)",
            transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
          }}
        >
          <div className="text-muted-foreground text-xs mb-2">Total Revenue (This Week)</div>
          <div className="text-2xl font-bold text-primary">
            ${animatedRevenue.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs text-primary">
            <TrendingUp className="w-3 h-3" />
            <span>+18.5% from last week</span>
          </div>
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
                    <div className="text-muted-foreground text-xs truncate">{order.customer}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-foreground font-semibold text-sm">${order.total.toLocaleString()}</div>
                    <div className="text-muted-foreground text-xs">{order.date}</div>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${config.color} transition-all duration-500`}
                      style={{
                        width:
                          order.status === "dispatched"
                            ? "100%"
                            : order.status === "invoiced"
                            ? "66%"
                            : "33%",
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

        {/* Sales Funnel */}
        <div
          className="pt-4 border-t border-border"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.3s ease-out",
            transitionDelay: "450ms",
          }}
        >
          <div className="text-muted-foreground text-xs mb-3">Sales Pipeline</div>
          <div className="space-y-2">
            {[
              { label: "Confirmed", value: 1, color: "bg-muted" },
              { label: "Invoiced", value: 1, color: "bg-info" },
              { label: "Dispatched", value: 1, color: "bg-primary" },
            ].map((stage, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="text-muted-foreground text-xs w-20">{stage.label}</div>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${stage.color} transition-all duration-500`}
                    style={{
                      width: "100%",
                      opacity: isVisible ? 1 : 0,
                      transitionDelay: `${500 + index * 50}ms`,
                    }}
                  />
                </div>
                <div className="text-muted-foreground text-xs w-8 text-right">{stage.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
