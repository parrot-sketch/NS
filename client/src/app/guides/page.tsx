/**
 * User Guides Page
 * Public page displaying all admin user guides
 */

"use client";

import { useRouter } from "next/navigation";
import {
  BookOpen,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingCart,
  Truck,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Guide {
  id: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
  color: string;
  file: string;
  sections: string[];
}

const guides: Guide[] = [
  {
    id: "locations",
    title: "Location Configuration",
    description: "Set up and manage locations, templates, and groups for your inventory system",
    icon: MapPin,
    color: "from-blue-500 to-cyan-500",
    file: "USER_GUIDE_LOCATIONS.md",
    sections: [
      "Creating Locations",
      "Location Configuration",
      "Environmental Controls",
      "Access Control",
      "Templates & Groups",
    ],
  },
  {
    id: "inventory",
    title: "Inventory Setup",
    description: "Configure reference data, products, and initial stock levels",
    icon: Package,
    color: "from-purple-500 to-pink-500",
    file: "USER_GUIDE_INVENTORY.md",
    sections: [
      "Reference Data Setup",
      "Product Creation",
      "Initial Stock",
      "Inventory Settings",
      "Valuation Methods",
    ],
  },
  {
    id: "purchases",
    title: "Purchase Module",
    description: "Manage vendors, purchase orders, bills, and payments",
    icon: ShoppingBag,
    color: "from-orange-500 to-red-500",
    file: "USER_GUIDE_PURCHASES.md",
    sections: [
      "Vendor Management",
      "Purchase Orders",
      "Receiving Stock",
      "Bill Creation",
      "Payment Recording",
    ],
  },
  {
    id: "sales",
    title: "Sales Module",
    description: "Manage customers, sales orders, invoices, and payments",
    icon: ShoppingCart,
    color: "from-yellow-500 to-orange-500",
    file: "USER_GUIDE_SALES.md",
    sections: [
      "Customer Management",
      "Sales Orders",
      "Order Dispatching",
      "Invoice Creation",
      "Payment Recording",
    ],
  },
  {
    id: "dispatch",
    title: "Dispatch Module",
    description: "Process and track order fulfillment and shipping",
    icon: Truck,
    color: "from-red-500 to-pink-500",
    file: "USER_GUIDE_DISPATCH.md",
    sections: [
      "Creating Dispatches",
      "COGS Calculation",
      "Dispatch Tracking",
      "Workflow Best Practices",
    ],
  },
];

export default function UserGuidesPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/landing"
                className="flex items-center gap-2 text-foreground hover:text-primary transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
                <span className="font-semibold">Back to Landing</span>
              </Link>
            </div>
            <Link
              href="/auth/login"
              className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-primary/5 border-b border-border">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(120,119,198,0.1),transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-6 py-20 lg:py-28">
          <div className="text-center max-w-3xl mx-auto space-y-6">
           
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground tracking-tight">
              BKG-STOCK User Guides
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Comprehensive guides to help you configure and use BKG-STOCK effectively. 
              Learn how to set up your inventory system, manage purchases and sales, and optimize your workflows.
            </p>
          </div>
        </div>
      </section>

      {/* Guides Grid */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {guides.map((guide) => {
            const Icon = guide.icon;
            return (
              <Card
                key={guide.id}
                className="group relative overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className={cn(
                  "absolute top-0 left-0 right-0 h-1 bg-gradient-to-r",
                  guide.color
                )} />
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className={cn(
                        "w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg",
                        guide.color
                      )}
                    >
                      <Icon className="h-7 w-7 text-white" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl font-bold text-foreground mb-2">
                    {guide.title}
                  </CardTitle>
                  <CardDescription className="text-base leading-relaxed">
                    {guide.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Sections Preview */}
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                      Topics Covered
                    </p>
                    <ul className="space-y-2">
                      {guide.sections.map((section, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-foreground">
                          <span className="text-primary mt-1">•</span>
                          <span>{section}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action Button */}
                  <Link href={`/guides/${guide.id}`} className="block mt-6">
                    <Button
                      variant="primary"
                      className="w-full group-hover:shadow-lg transition-all"
                    >
                      <span>Read Guide</span>
                      <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Quick Start Section */}
      <section className="bg-gradient-to-br from-muted/50 to-muted/30 border-y border-border py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center space-y-4">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">Getting Started</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                New to BKG-STOCK? Follow these guides in order for the best setup experience.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {guides.slice(0, 3).map((guide, idx) => {
                const Icon = guide.icon;
                return (
                  <div
                    key={guide.id}
                    className="relative bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="shrink-0">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                          <span className="text-2xl font-bold text-primary">{idx + 1}</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground mb-1">{guide.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {guide.description}
                        </p>
                        <Link
                          href={`/guides/${guide.id}`}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-3"
                        >
                          Read guide
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
          <CardContent className="p-8 md:p-12 text-center space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Ready to Get Started?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Access your BKG-STOCK account to begin configuring your inventory system.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button variant="primary" size="lg" onClick={() => router.push("/auth/login")}>
                Sign In to Your Account
              </Button>
              <Button variant="outline" size="lg" onClick={() => router.push("/landing")}>
                Learn More About BKG-STOCK
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

