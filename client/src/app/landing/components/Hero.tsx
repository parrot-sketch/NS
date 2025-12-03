/**
 * Hero Section Component
 * Full viewport hero with value proposition and CTAs
 */

"use client";

import { useRouter } from "next/navigation";
import { ArrowDown, Play, Shield, CheckCircle, Package } from "lucide-react";

// Background patterns using SVG data URLs for clean medical motifs
const medicalPattern = `data:image/svg+xml,%3csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3e%3cg fill='none' fill-rule='evenodd'%3e%3cg fill='%235f0f40' fill-opacity='0.03'%3e%3ccircle cx='7' cy='7' r='1.5'/%3e%3ccircle cx='30' cy='30' r='1'/%3e%3ccircle cx='53' cy='53' r='1.25'/%3e%3ccircle cx='37' cy='7' r='1'/%3e%3ccircle cx='7' cy='37' r='1.25'/%3e%3c/g%3e%3c/g%3e%3c/svg%3e`;

const heroHighlights = [
  "Purpose-built for hospitals, clinics, and pharmacies",
  "Mobile-ready dashboards for on-the-go teams",
  "Enterprise security, HIPAA-friendly controls",
];

export default function Hero() {
  const router = useRouter();

  const handleScrollToFeatures = () => {
    const el = document.getElementById("features");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative isolate overflow-hidden bg-background"
             style={{backgroundImage: `url("${medicalPattern}")`,
                     backgroundSize: '60px 60px',
                     backgroundPosition: '0 0',
                     backgroundRepeat: 'repeat'}}>
      {/* Background decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 right-0 h-[500px] w-[500px] rounded-full bg-[#5f0f40]/8 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-[400px] w-[400px] rounded-full bg-[#0f4c5c]/8 blur-3xl" />
        <div className="absolute top-1/3 -left-20 h-[300px] w-[300px] rounded-full bg-[#9a031e]/6 blur-3xl" />
        <div className="absolute top-1/4 right-1/4 h-[200px] w-[200px] rounded-full bg-[#fb8b24]/4 blur-3xl" />
      </div>

      {/* Main container with better max-width */}
      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
        {/* Navigation */}
        <nav className="flex items-center justify-between  px-6 py-4 backdrop-blur my-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5f0f40] to-[#9a031e] flex items-center justify-center text-white font-semibold shadow-lg shadow-[#5f0f40]/20">
              BKG
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">BKG-STOCK</p>
              <p className="text-xs text-muted-foreground">Clinical supply cloud</p>
            </div>
          </div>
          <button
            onClick={() => router.push("/auth/login")}
            className="text-sm font-semibold text-foreground hover:text-accent transition-colors dark:text-foreground dark:hover:text-accent"
          >
            Sign in
          </button>
        </nav>

        {/* Hero content with improved grid */}
        <div className="grid lg:grid-cols-2 gap-8 xl:gap-12 2xl:gap-16 items-center py-8 lg:py-10 xl:py-12 min-h-[calc(100vh-140px)]">
          {/* Left column - Content */}
          <div className="space-y-5 lg:space-y-6 max-w-2xl lg:max-w-none">
           

            {/* Headline and description */}
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-4xl xl:text-5xl font-bold leading-tight tracking-tight text-foreground">
                Inventory clarity for every medical facility.
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                Monitor stock across locations, automate compliance workflows, and keep every ward
                supplied — from a single command center.
              </p>
            </div>

            {/* Feature highlights */}
            <div className="space-y-3">
              {heroHighlights.map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm lg:text-base text-foreground">
                  <CheckCircle className="h-4 w-4 shrink-0 text-accent dark:text-accent mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* Primary CTA - Prominent */}
            <div className="pt-2">
              <div className="rounded-2xl border border-primary/30 dark:border-accent/30 bg-primary/5 dark:bg-accent/10 p-4 mb-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary dark:text-accent mb-2">Start Your Pilot</p>
                <p className="text-sm text-foreground mb-4">
                  Pilot BKG-STOCK with your real data in under a week. Mobile onboarding concierge included.
                </p>
                <button
                  onClick={() => router.push("/auth/login")}
                  className="w-full rounded-xl bg-primary px-8 py-4 text-base font-bold text-primary-foreground shadow-lg shadow-primary/40 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/50 hover:bg-primary/90"
                >
                  Start Your Pilot Now →
                </button>
              </div>
              
              {/* Secondary CTA */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleScrollToFeatures}
                  className="w-full sm:w-auto rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-muted hover:border-border/80"
                >
                  Explore Features
                </button>
                <button
                  onClick={() => {
                    const pricing = document.getElementById("pricing-cta");
                    if (pricing) pricing.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full sm:w-auto rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-muted hover:border-border/80"
                >
                  View Full Program
                </button>
              </div>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-3 gap-3 lg:gap-4 pt-4">
              <div className="rounded-xl border border-border/70 bg-card/70 p-3 lg:p-4">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Facilities</p>
                <p className="text-2xl lg:text-3xl font-bold text-foreground mb-0.5">520+</p>
                <p className="text-[10px] text-muted-foreground">hospital & clinic sites</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/70 p-3 lg:p-4">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Accuracy</p>
                <p className="text-2xl lg:text-3xl font-bold text-foreground mb-0.5">99.3%</p>
                <p className="text-[10px] text-muted-foreground">inventory reconciled</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/70 p-3 lg:p-4">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Time saved</p>
                <p className="text-2xl lg:text-3xl font-bold text-foreground mb-0.5">12h</p>
                <p className="text-[10px] text-muted-foreground">per team each week</p>
              </div>
            </div>
          </div>

          {/* Right column - Feature Visual Showcase */}
          <div className="relative h-full flex items-center">
            {/* Glow effect */}
            <div className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-linear-to-br from-primary/20 via-complementary-teal/10 to-transparent opacity-70 blur-3xl" />
            
            {/* Feature highlights visual */}
            <div className="relative w-full grid grid-cols-2 gap-4">
              {/* Feature cards instead of detailed mockups */}
              <div className="rounded-2xl border border-border/60 bg-card/90 p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-accent/20 flex items-center justify-center">
                    <Package className="w-5 h-5 text-primary dark:text-accent" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Real-Time Tracking</p>
                    <p className="text-lg font-bold text-foreground">Multi-Location</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Warehouses</span>
                    <span className="font-semibold text-foreground">12</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Departments</span>
                    <span className="font-semibold text-foreground">45+</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Live Sync</span>
                    <span className="flex items-center gap-1 text-primary dark:text-accent">
                      <div className="w-2 h-2 rounded-full bg-primary dark:bg-accent animate-pulse"></div>
                      Active
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="rounded-2xl border border-border/60 bg-card/90 p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-accent/20 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary dark:text-accent" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Compliance</p>
                    <p className="text-lg font-bold text-foreground">HIPAA Ready</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">Full Audit Trail</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">Batch Tracking</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">Expiry Management</span>
                  </div>
                </div>
              </div>
              
              <div className="rounded-2xl border border-border/60 bg-card/90 p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-accent/20 flex items-center justify-center">
                    <Play className="w-5 h-5 text-primary dark:text-accent" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Automation</p>
                    <p className="text-lg font-bold text-foreground">Smart Alerts</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Low Stock</span>
                    <span className="font-semibold text-warning">58 items</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Expiring Soon</span>
                    <span className="font-semibold text-warning">12 batches</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Auto-Reorder</span>
                    <span className="font-semibold text-primary dark:text-accent">Enabled</span>
                  </div>
                </div>
              </div>
              
              <div className="rounded-2xl border border-border/60 bg-card/90 p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-accent/20 flex items-center justify-center">
                    <ArrowDown className="w-5 h-5 text-primary dark:text-accent" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Workflow</p>
                    <p className="text-lg font-bold text-foreground">Purchase Flow</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">PO Creation</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">Receiving</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-primary dark:text-accent" />
                    <span className="text-foreground">Vendor Management</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="flex justify-center pb-4 lg:pb-6">
          <button
            onClick={handleScrollToFeatures}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border/40 dark:border-accent/30 text-foreground/60 dark:text-accent transition-all hover:text-foreground dark:hover:text-accent hover:border-border/60 dark:hover:border-accent/50 hover:scale-110"
            aria-label="Scroll to next section"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}