/**
 * Multi-Location Mockup Component
 * Animated location management preview
 */

"use client";

import { useState, useEffect } from "react";
import { MapPin, Building2, Package, TrendingUp, CheckCircle } from "lucide-react";

interface Location {
  name: string;
  type: string;
  products: number;
  value: number;
  status: "active" | "inactive";
}

const locations: Location[] = [
  { name: "Main Warehouse", type: "Warehouse", products: 1247, value: 125430, status: "active" },
  { name: "Pharmacy - Downtown", type: "Pharmacy", products: 342, value: 45230, status: "active" },
  { name: "Clinic A", type: "Clinic", products: 189, value: 18950, status: "active" },
  { name: "Clinic B", type: "Clinic", products: 156, value: 12450, status: "active" },
];

export default function LocationMockup() {
  const [isVisible, setIsVisible] = useState(false);
  const [visibleLocations, setVisibleLocations] = useState<number[]>([]);
  const [animatedTotal, setAnimatedTotal] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            // Subtle total value animation
            animateTotal(0, 202060, 1500);
            // Stagger location appearance
            locations.forEach((_, index) => {
              setTimeout(() => {
                setVisibleLocations((prev) => [...prev, index]);
              }, index * 100);
            });
          }
        });
      },
      { threshold: 0.2 }
    );

    const element = document.getElementById("location-mockup");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  const animateTotal = (start: number, end: number, duration: number) => {
    const startTime = performance.now();
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      const current = Math.floor(start + (end - start) * eased);
      setAnimatedTotal(current);
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  };

  return (
    <div
      id="location-mockup"
      className={`relative rounded-lg overflow-hidden bg-card border border-border shadow-sm transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Header */}
      <div className="bg-muted/30 border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MapPin className="w-5 h-5 text-primary" />
          <h3 className="text-foreground font-semibold text-sm">Multi-Location Management</h3>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-primary" />
          <span className="text-muted-foreground text-xs">4 Locations</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Total Summary */}
        <div
          className="bg-primary/10 rounded-lg p-4 border border-primary/20"
          style={{
            opacity: isVisible ? 1 : 0,
            transform: isVisible ? "translateY(0)" : "translateY(4px)",
            transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
          }}
        >
          <div className="text-muted-foreground text-xs mb-2">Total Inventory Value (All Locations)</div>
          <div className="text-2xl font-bold text-primary">
            ${animatedTotal.toLocaleString()}
          </div>
          <div className="flex items-center gap-4 mt-3 text-xs">
            <div className="flex items-center gap-2">
              <Building2 className="w-3 h-3 text-primary" />
              <span className="text-muted-foreground">4 Active Locations</span>
            </div>
            <div className="flex items-center gap-2">
              <Package className="w-3 h-3 text-primary" />
              <span className="text-muted-foreground">1,934 Products</span>
            </div>
          </div>
        </div>

        {/* Locations List */}
        <div className="space-y-3">
          {locations.map((location, index) => {
            const isVisible = visibleLocations.includes(index);
            const percentage = (location.value / 202060) * 100;

            return (
              <div
                key={index}
                className="bg-muted/30 rounded-lg p-4 border border-border hover:border-primary/50 transition-colors duration-200 group"
                style={{
                  animationDelay: `${index * 100}ms`,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? "translateX(0)" : "translateX(-8px)",
                  transition: "opacity 0.3s ease-out, transform 0.3s ease-out",
                }}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-primary shrink-0" />
                      <h4 className="text-foreground font-semibold text-sm">{location.name}</h4>
                      <div className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                        <span className="text-primary text-xs font-medium">{location.type}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>{location.products} products</span>
                      <span>•</span>
                      <span>${location.value.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary"></div>
                    <span className="text-primary text-xs font-medium capitalize">{location.status}</span>
                  </div>
                </div>

                {/* Value Bar */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        opacity: isVisible ? 1 : 0,
                      }}
                    />
                  </div>
                  <div className="text-muted-foreground text-xs w-16 text-right">
                    {percentage.toFixed(1)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Location Stats */}
        <div
          className="pt-4 border-t border-border grid grid-cols-3 gap-3"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.3s ease-out",
            transitionDelay: "400ms",
          }}
        >
          {[
            { label: "Warehouses", value: "1", icon: Building2 },
            { label: "Pharmacies", value: "1", icon: Package },
            { label: "Clinics", value: "2", icon: MapPin },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="bg-muted/30 rounded-lg p-3 border border-border text-center"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 p-2 mx-auto mb-2">
                  <Icon className="w-full h-full text-primary" />
                </div>
                <div className="text-foreground font-semibold text-sm mb-0.5">{stat.value}</div>
                <div className="text-muted-foreground text-xs">{stat.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
