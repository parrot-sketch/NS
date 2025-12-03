/**
 * How It Works Section Component
 * Step-by-step process visualization
 */

"use client";

import { Compass, LogIn, PackageCheck, Repeat } from "lucide-react";

const steps = [
  {
    icon: LogIn,
    title: "Secure sign-in",
    description: "Clinicians authenticate with SSO or magic links. The system tailors navigation to their role instantly.",
  },
  {
    icon: Compass,
    title: "Guided setup",
    description: "A 5-minute mobile checklist prompts location creation, barcode preferences, and approval routing.",
  },
  {
    icon: PackageCheck,
    title: "Capture inventory",
    description: "Scan shelves or import from CSV. Smart defaults generate SKUs, min/max levels, and expiry reminders.",
  },
  {
    icon: Repeat,
    title: "Automate flows",
    description: "Enable purchase, dispatch, and billing playbooks so paperwork happens in the background.",
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-background px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="text-center space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">3-minute orientation</p>
          <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">From login to live insights faster than a coffee break.</h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            The onboarding flow was rebuilt for phones first, so admins can stand up a facility on a tablet at the loading dock.
          </p>
        </div>

        <ol className="mt-10 space-y-6 border-l border-border pl-6">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="relative space-y-2">
                <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {index + 1}
                </span>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Icon className="h-4 w-4 text-primary" />
                  {step.title}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
