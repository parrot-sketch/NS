/**
 * Use Cases Section Component
 * Industry-specific use cases
 */

"use client";

import { Building2, Pill, Stethoscope, Truck } from "lucide-react";

const personas = [
  {
    icon: Building2,
    label: "Hospital networks",
    blurb: "Unify OR, ICU, cath lab, and pharmacy stock levels with role-based controls.",
  },
  {
    icon: Stethoscope,
    label: "Outpatient clinics",
    blurb: "Spin up satellite sites with guided workflows and preset formularies.",
  },
  {
    icon: Pill,
    label: "Pharmacies & compounding",
    blurb: "Manage DEA lots, expiries, and FEFO-ready fulfillment from any device.",
  },
  {
    icon: Truck,
    label: "Distributors & EMS",
    blurb: "Dispatch kits, track consignment cabinets, and monitor ambulance bags in real time.",
  },
];

export default function UseCases() {
  return (
    <section className="bg-card/30 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Built for the teams that never stop moving.
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Pick the persona that matches your workflow—each one gets a curated starter kit and mobile shortcuts.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {personas.map((persona) => {
            const Icon = persona.icon;
            return (
              <article
                key={persona.label}
                className="rounded-2xl border border-border/60 bg-background/80 p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-primary/10 p-2 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{persona.label}</p>
                </div>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{persona.blurb}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
