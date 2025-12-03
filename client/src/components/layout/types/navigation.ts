import type { Permission } from "@/types/auth";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: Permission;
  quickAction?: {
    href: string;
    permission?: Permission;
  };
}

export interface NavSection {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
  permission?: Permission;
  defaultExpanded?: boolean;
}
