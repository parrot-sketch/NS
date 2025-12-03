import type { NavItem } from "../types/navigation";

interface NavItemButtonProps {
  item: NavItem;
  isActive: boolean;
  isDisabled: boolean;
  onClick: () => void;
  isMounted: boolean;
  isNested?: boolean;
}

export default function NavItemButton({
  item,
  isActive,
  isDisabled,
  onClick,
  isMounted,
  isNested = false,
}: NavItemButtonProps) {
  const Icon = item.icon;

  const baseClass =
    "flex-1 flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transform transition-transform disabled:opacity-60 disabled:cursor-not-allowed nav-button-hover";
  const activeClass = isActive
    ? isNested
      ? "bg-[#5f0f40]/80 text-primary-foreground"
      : "bg-[#5f0f40] text-primary-foreground shadow-lg shadow-[#5f0f40]/40"
    : "text-muted-foreground hover:bg-card/40 hover:text-foreground hover:scale-105";

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className={`${baseClass} ${activeClass}`}
    >
      {isMounted && <Icon className="h-4 w-4 shrink-0 nav-icon-blend" />}
      <span className="flex-1 text-left">{item.name}</span>
    </button>
  );
}
