/**
 * Dashboard Layout Component
 * Main layout for the admin dashboard with sidebar and header
 */

"use client";

import { useState } from "react";
import { useAuth } from "@/hooks";
import { ThemeStyleProvider } from "./theme/ThemeStyleProvider";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";
import Logo from "@/components/ui/Logo";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <ThemeStyleProvider>
      <div className="flex h-screen bg-background">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <DashboardSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Header with dark sidebar theme */}
          <header className="flex h-16 items-center justify-between colored-sidebar border-b border-[var(--sidebar-border)] px-4 lg:px-6">
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-[var(--sidebar-icon)] hover:text-[var(--sidebar-accent)]"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <div className="flex flex-1 justify-end">
              <DashboardHeader onMenuClick={() => setSidebarOpen(true)} />
            </div>
          </header>

          <main className="flex-1 overflow-y-auto bg-background">
            {children}
          </main>
        </div>
      </div>
    </ThemeStyleProvider>
  );
}

