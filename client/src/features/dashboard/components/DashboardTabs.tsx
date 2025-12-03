/**
 * Dashboard Tabs Component
 * Tab navigation for Dashboard, Getting Started, and Recent Updates
 */

"use client";

import { useState } from "react";
import { useAuth } from "@/hooks";
import { cn } from "@/lib/utils";
import Dashboard from "./Dashboard";
import GettingStarted from "./GettingStarted";

type TabId = "dashboard" | "getting-started";

interface Tab {
  id: TabId;
  label: string;
}

const TABS: Tab[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "getting-started", label: "Getting Started" },
];

export default function DashboardTabs() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "getting-started":
        return <GettingStarted />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Tabs */}
      <div className="border-b border-border bg-background sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav
            className="flex gap-4 sm:gap-8 overflow-x-auto scrollbar-none -mb-px"
            aria-label="Dashboard tabs"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "whitespace-nowrap border-b-2 px-1 py-3 text-xs sm:text-sm font-medium transition-colors",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6">{renderTabContent()}</div>
    </div>
  );
}




