/**
 * Landing Page
 * Marketing page shown before authentication
 */

"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks";
import Hero from "./components/Hero";
import DashboardPreview from "./components/DashboardPreview";
import Features from "./components/Features";
import Testimonials from "./components/Testimonials";
import PricingCTA from "./components/PricingCTA";
import Footer from "./components/Footer";

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const primaryAction = useMemo(() => {
    if (isLoading) {
      return {
        label: "Checking session…",
        onClick: () => undefined,
        disabled: true,
      };
    }

    if (isAuthenticated) {
      return {
        label: "Go to dashboard",
        onClick: () => router.push("/"),
        disabled: false,
      };
    }

    return {
      label: "Request access",
      onClick: () => router.push("/auth/login"),
      disabled: false,
    };
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero: core story + primary CTA */}
      <Hero />

      {/* Product snapshots: quick visual proof */}
      <DashboardPreview />

      {/* Key capabilities: concise, scannable grid */}
      <Features />

      {/* Social proof: real-world validation */}
      <Testimonials />

      {/* Final call-to-action into the app */}
      <PricingCTA primaryCta={primaryAction} />

      {/* Footer with basic nav */}
      <Footer />
    </div>
  );
}
