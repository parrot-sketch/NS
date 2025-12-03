"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface InventoryHeaderStat {
  label: string;
  value: string | number;
  icon?: ReactNode;
}

interface InventoryHeaderStatsSectionProps {
  stats: InventoryHeaderStat[];
}

export function InventoryHeaderStatsSection({
  stats,
}: InventoryHeaderStatsSectionProps) {
  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const label = stat.label.toLowerCase();

        // Choose subtle accent per stat using the new palette
        let cardClass =
          "rounded-lg border border-border bg-card p-4 shadow-sm transition-colors";
        let chipClass =
          "rounded-full bg-primary/10 p-2 text-primary flex items-center justify-center";

        if (label.includes("value")) {
          // Financial emphasis: deep teal
          chipClass =
            "rounded-full bg-[#0f4c5c]/15 p-2 text-[#0f4c5c] flex items-center justify-center";
        } else if (label.includes("low stock")) {
          // Warning: orange
          cardClass = cn(cardClass, "border-[#fb8b24]/40 bg-[#fb8b24]/5");
          chipClass =
            "rounded-full bg-[#fb8b24]/20 p-2 text-[#fb8b24] flex items-center justify-center";
        } else if (label.includes("adjustment")) {
          // Compliance / safety: crimson violet
          chipClass =
            "rounded-full bg-[#5f0f40]/15 p-2 text-[#5f0f40] flex items-center justify-center";
        }

        return (
          <div key={stat.label} className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {stat.value}
                </p>
              </div>
              {stat.icon && <div className={chipClass}>{stat.icon}</div>}
            </div>
          </div>
        );
      })}
    </section>
  );
}



