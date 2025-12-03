/**
 * Enhanced Dashboard Mockup Component
 * Premium animated dashboard preview with modern design
 */

"use client";

import { useState, useEffect } from "react";
import { Package, TrendingUp, AlertTriangle, ShoppingCart, DollarSign, ArrowUp, ArrowDown } from "lucide-react";

interface Metric {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  trend?: number;
}

const metrics: Metric[] = [
  { icon: Package, label: "Total Inventory", value: "$125,430", trend: 5.2 },
  { icon: DollarSign, label: "Today's Revenue", value: "$4,250", trend: 12.5 },
  { icon: ShoppingCart, label: "Pending Orders", value: "23", trend: -3.1 },
  { icon: AlertTriangle, label: "Low Stock Alerts", value: "8", trend: -15.0 },
];

export default function DashboardMockup() {
  const [isVisible, setIsVisible] = useState(false);
  const [animatedValues, setAnimatedValues] = useState({
    inventory: 0,
    revenue: 0,
    orders: 0,
    alerts: 0,
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            animateValue("inventory", 0, 125430, 1500);
            animateValue("revenue", 0, 4250, 1500);
            animateValue("orders", 0, 23, 1200);
            animateValue("alerts", 0, 8, 1000);
          }
        });
      },
      { threshold: 0.2 }
    );

    const element = document.getElementById("dashboard-mockup");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  const animateValue = (key: string, start: number, end: number, duration: number) => {
    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(start + (end - start) * eased);
      
      setAnimatedValues((prev) => ({
        ...prev,
        [key]: current,
      }));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  };

  const chartData = [52, 68, 55, 82, 65, 78, 72];
  const maxHeight = Math.max(...chartData);

  return (
    <div
      id="dashboard-mockup"
      className={`relative rounded-2xl overflow-hidden bg-gradient-to-br from-card via-card to-muted/30 border border-border/60 shadow-2xl backdrop-blur-sm transition-all duration-700 ${
        isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
      }`}
    >
      {/* Header with subtle gradient */}
      <div className="bg-gradient-to-r from-muted/40 via-muted/30 to-muted/20 border-b border-border/50 p-3 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-primary shadow-lg shadow-primary/50 animate-pulse"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-warning/60"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground/30"></div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
          <span className="text-muted-foreground text-xs font-semibold tracking-wide">BKG-STOCK LIVE</span>
        </div>
        <div className="w-20 h-3 bg-muted/50 rounded-full"></div>
      </div>

      {/* Content */}
      <div className="p-4 lg:p-5 space-y-4">
        {/* Metrics Grid - Enhanced Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {metrics.map((metric, index) => {
            const Icon = metric.icon;
            const value = index === 0 ? `$${animatedValues.inventory.toLocaleString()}` :
                         index === 1 ? `$${animatedValues.revenue.toLocaleString()}` :
                         index === 2 ? animatedValues.orders.toString() :
                         animatedValues.alerts.toString();

            const isPositive = metric.trend && metric.trend > 0;
            const TrendIcon = isPositive ? ArrowUp : ArrowDown;

            return (
              <div
                key={index}
                className="group relative bg-gradient-to-br from-muted/40 to-muted/20 rounded-xl p-3 lg:p-4 border border-border/60 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300 cursor-pointer overflow-hidden"
                style={{
                  animationDelay: `${index * 80}ms`,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? "translateY(0)" : "translateY(10px)",
                  transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
                }}
              >
                {/* Subtle hover glow */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                <div className="relative">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 p-2 mb-2 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-full h-full text-primary" />
                  </div>
                  <div className="text-muted-foreground text-[10px] font-medium mb-1.5">{metric.label}</div>
                  <div className="text-lg lg:text-xl font-bold text-foreground mb-1.5">{value}</div>
                  {metric.trend && (
                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-full ${
                      isPositive 
                        ? "bg-primary/10 text-primary" 
                        : "bg-muted-foreground/10 text-muted-foreground"
                    }`}>
                      <TrendIcon className="w-3 h-3" />
                      {Math.abs(metric.trend)}%
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Chart Section - Enhanced */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Sales Trend Chart */}
          <div className="lg:col-span-2 bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-4 border border-border/50 hover:border-border/80 transition-colors duration-300">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-foreground font-bold text-sm mb-0.5">Weekly Revenue</h3>
                <p className="text-[10px] text-muted-foreground">Last 7 days performance</p>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                Revenue
              </div>
            </div>
            <div className="h-32 flex items-end justify-between gap-2 lg:gap-3">
              {chartData.map((height, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-3 group/bar cursor-pointer"
                  style={{
                    animationDelay: `${i * 60}ms`,
                    opacity: isVisible ? 1 : 0,
                    transform: isVisible ? "translateY(0)" : "translateY(12px)",
                    transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
                  }}
                >
                  {/* Tooltip on hover */}
                  <div className="opacity-0 group-hover/bar:opacity-100 transition-opacity text-xs font-semibold text-foreground bg-card border border-border rounded-lg px-2 py-1 shadow-lg mb-1">
                    ${height}k
                  </div>
                  <div
                    className="w-full bg-gradient-to-t from-primary to-primary/70 rounded-t-lg transition-all duration-300 hover:from-primary/90 hover:to-primary/60 relative overflow-hidden"
                    style={{
                      height: `${(height / maxHeight) * 100}%`,
                      minHeight: "12px",
                    }}
                  >
                    {/* Shimmer effect */}
                    <div className="absolute inset-0 bg-gradient-to-t from-transparent via-white/20 to-transparent translate-y-full group-hover/bar:translate-y-[-100%] transition-transform duration-700" />
                  </div>
                  <div className="text-muted-foreground text-xs font-medium group-hover/bar:text-foreground transition-colors">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activities - Enhanced */}
          <div className="bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-4 border border-border/50">
            <h3 className="text-foreground font-bold text-sm mb-3">Recent Activity</h3>
            <div className="space-y-3">
              {[
                { type: "Purchase Order", item: "Medical Supplies", time: "2m ago", color: "bg-primary" },
                { type: "Sale Completed", item: "Order #1234", time: "15m ago", color: "bg-green-500" },
                { type: "Stock Adjusted", item: "Inventory Update", time: "1h ago", color: "bg-warning" },
                { type: "Order Dispatched", item: "Order #1230", time: "2h ago", color: "bg-blue-500" },
              ].map((activity, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 pb-3 border-b border-border/50 last:border-0 group/activity hover:translate-x-1 transition-transform duration-200"
                  style={{
                    animationDelay: `${i * 120}ms`,
                    opacity: isVisible ? 1 : 0,
                    transform: isVisible ? "translateX(0)" : "translateX(-8px)",
                    transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
                  }}
                >
                  <div className={`w-2 h-2 rounded-full ${activity.color} mt-2 shrink-0 group-hover/activity:scale-125 transition-transform shadow-lg`}></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-foreground text-sm font-semibold mb-0.5 truncate">{activity.type}</div>
                    <div className="text-muted-foreground text-xs truncate mb-1">{activity.item}</div>
                    <div className="text-muted-foreground/60 text-xs font-medium">{activity.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}