import { ChevronDown, ChevronRight } from "lucide-react";
import type { NavSection } from "../types/navigation";

interface NavSectionHeaderProps {
  section: NavSection;
  isExpanded: boolean;
  hasActive: boolean;
  onToggle: () => void;
  isMounted: boolean;
}

export default function NavSectionHeader({
  section,
  isExpanded,
  hasActive,
  onToggle,
  isMounted,
}: NavSectionHeaderProps) {
  const SectionIcon = section.icon;

  return (
    <button
      onClick={onToggle}
      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transform transition-transform nav-button-hover ${
        hasActive
          ? "text-foreground bg-[#5f0f40]/25 border border-[#5f0f40]/60 shadow-sm"
          : "text-muted-foreground hover:bg-card/40 hover:text-foreground hover:scale-105"
      }`}
    >
      {isMounted && <SectionIcon className="h-5 w-5 shrink-0 nav-icon-blend" />}
      <span className="flex-1 text-left">{section.name}</span>
      {isMounted &&
        (isExpanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-current" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-current" />
        ))}
    </button>
  );
}
