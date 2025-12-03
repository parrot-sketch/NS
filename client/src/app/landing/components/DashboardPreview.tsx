"use client";

import { useState, useEffect } from "react";
import { LayoutDashboard } from "lucide-react";
import DashboardMockup from "./mockups/DashboardMockup";
import InventoryMockup from "./mockups/InventoryMockup";

// Subtle background pattern for section consistency
const dashboardPattern = `data:image/svg+xml,%3csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3e%3cg fill='none' fill-rule='evenodd'%3e%3cg fill='%235f0f40' fill-opacity='0.03'%3e%3ccircle cx='5' cy='5' r='0.5'/%3e%3ccircle cx='20' cy='20' r='1'/%3e%3ccircle cx='35' cy='35' r='0.5'/%3e%3ccircle cx='15' cy='25' r='0.75'/%3e%3ccircle cx='25' cy='15' r='0.75'/%3e%3c/g%3e%3c/g%3e%3c/svg%3e`;

export default function DashboardPreview() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.1 }
    );

    const element = document.getElementById("dashboard-preview");
    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section 
      id="dashboard-preview" 
      className="relative px-4 py-20 sm:py-24 lg:py-28 bg-background"
      style={{
        backgroundImage: `url("${dashboardPattern}")`,
        backgroundSize: '40px 40px',
        backgroundPosition: '0 0',
        backgroundRepeat: 'repeat'
      }}
    >
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-12 flex flex-col sm:flex-row items-start gap-4 sm:items-center">
          <div className="rounded-2xl bg-primary/10 dark:bg-accent/20 p-3 text-primary dark:text-accent shrink-0">
            <LayoutDashboard className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">System Capabilities</p>
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl leading-tight mb-3">
              Real-time visibility into your entire inventory operation.
            </h2>
            <p className="text-base text-muted-foreground sm:text-lg max-w-3xl">
              Monitor critical metrics, track alerts, and manage approvals from a unified dashboard designed for both operational teams and executives.
            </p>
          </div>
        </div>

        {/* Mockups Grid - Dashboard and Inventory side by side */}
        <div
          className={`grid lg:grid-cols-2 gap-6 lg:gap-8 xl:gap-12 items-center transition-all duration-1000 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          {/* Dashboard Mockup - Left Side */}
          <div className="relative flex justify-center lg:justify-end">
            {/* Glow effect */}
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 via-primary/8 to-transparent opacity-60 blur-3xl" />
            
            <div className="relative transform transition-transform duration-500 hover:scale-[1.01] max-w-full">
              <div className="scale-75 sm:scale-85 md:scale-90 lg:scale-[0.85] xl:scale-95 origin-center">
                <DashboardMockup />
              </div>
            </div>
          </div>

          {/* Inventory Mockup - Right Side */}
          <div className="relative flex justify-center lg:justify-start">
            {/* Glow effect */}
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-accent/15 via-accent/8 to-transparent opacity-60 blur-3xl" />
            
            <div className="relative transform transition-transform duration-500 hover:scale-[1.01] max-w-full">
              <div className="scale-75 sm:scale-85 md:scale-90 lg:scale-[0.85] xl:scale-95 origin-center">
                <InventoryMockup />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
