/**
 * Benefits Section Component
 * Key value propositions with alternating layout
 */

"use client";

import { Clock, DollarSign, Shield, Sparkles, TrendingUp } from "lucide-react";

const benefits = [
  {
    icon: Shield,
    title: "Compliance-ready from day one",
    description: "Every transaction, lot movement, and signature is logged automatically and exportable for auditors.",
    stat: "100%",
    statLabel: "audit coverage",
  },
  {
    icon: DollarSign,
    title: "Waste reduction that shows up on P&L",
    description: "Paired expiry alerts and purchasing guardrails keep costly stockouts + write-offs under control.",
    stat: "30%",
    statLabel: "less product waste",
  },
  {
    icon: Clock,
    title: "Hours back to your staff",
    description: "Barcode-first workflows and automated reconciliation remove manual spreadsheets entirely.",
    stat: "10+ hrs",
    statLabel: "saved weekly",
  },
  {
    icon: TrendingUp,
    title: "Scales with multiple service lines",
    description: "Start with a single location and add ORs, pharmacies, or ambulance fleets without rework.",
    stat: "Unlimited",
    statLabel: "locations & teams",
  },
];

export default function Benefits() {
  return (
    <section className="bg-card/40 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="flex flex-col items-start gap-3 text-left sm:gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            measurable outcomes
          </div>
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
            Mobile-first doesn’t mean lightweight. It means clarity at every tier of care.
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Each outcome card is designed to snap into a single-column layout, so clinicians can skim it between rounds.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <article
                key={benefit.title}
                className="rounded-2xl border border-border/60 bg-background/70 p-5 shadow-sm shadow-black/5"
              >
                <div className="mb-4">
                  <div className="inline-flex items-center justify-center rounded-2xl bg-primary/10 p-2 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-foreground">{benefit.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{benefit.description}</p>
                <div className="mt-5 flex items-baseline gap-3">
                  <p className="text-3xl font-semibold text-primary">{benefit.stat}</p>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{benefit.statLabel}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
