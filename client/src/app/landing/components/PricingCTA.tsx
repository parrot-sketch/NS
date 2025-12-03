/**
 * Pricing CTA Section Component
 * Final call-to-action with pricing or trial offer
 */

"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

const perks = ["Mobile onboarding concierge", "HIPAA-ready architecture", "Realtime support during rollout"];

interface PricingCTAProps {
  primaryCta?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}

export default function PricingCTA({ primaryCta }: PricingCTAProps) {
  const router = useRouter();
  const primary = primaryCta ?? {
    label: "Request access",
    onClick: () => router.push("/auth/login"),
    disabled: false,
  };

  return (
    <section id="pricing-cta" className="relative px-4 py-20 sm:py-24 lg:py-28 bg-background">
      <div className="mx-auto max-w-5xl">
        <div className="relative rounded-3xl border border-border/60 bg-card/90 p-8 lg:p-12 shadow-2xl shadow-primary/10 overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
          </div>

          <div className="relative z-10">
            {/* Header */}
            <div className="text-center space-y-4 mb-8">
              <p className="inline-flex items-center rounded-full border border-primary/30 dark:border-accent/30 bg-primary/10 dark:bg-accent/20 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary dark:text-accent">
                Access program
              </p>
              <h2 className="text-3xl font-bold text-foreground sm:text-4xl lg:text-5xl leading-tight max-w-3xl mx-auto">
                Pilot BKG-STOCK with your real data in under a week.
              </h2>
              <p className="text-base text-muted-foreground sm:text-lg max-w-2xl mx-auto">
                We'll pair you with a deployment specialist so you can validate authentication, mobile flows, and compliance without touching production stock.
              </p>
            </div>

            {/* Perks */}
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              {perks.map((perk) => (
                <div
                  key={perk}
                  className="rounded-full border border-border/70 bg-background/50 px-5 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm"
                >
                  {perk}
                </div>
              ))}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <button
                onClick={primary.onClick}
                disabled={primary.disabled}
                className="rounded-2xl bg-primary px-10 py-5 text-lg font-bold text-primary-foreground shadow-lg shadow-primary/40 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/50 hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Start Your Pilot Now →
              </button>
              <button
                onClick={() => {
                  const features = document.getElementById("features");
                  if (features) features.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-2xl border-2 border-border px-8 py-5 text-base font-semibold text-foreground transition-all hover:bg-muted hover:border-primary/50"
              >
                Explore All Features
              </button>
            </div>

            {/* Footer note */}
            <p className="text-center text-sm text-muted-foreground">
              Need a security review packet? Email{" "}
              <a href="mailto:support@bkgstock.com" className="font-semibold text-primary dark:text-accent hover:underline">
                support@bkgstock.com
              </a>{" "}
              and we'll send it right away.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
