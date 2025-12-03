/**
 * SearchBar Component
 * Reusable search input with keyboard shortcuts and debouncing
 * Separation of concerns: Pure UI component, logic handled by useSearch hook
 */

"use client";

import { forwardRef } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SearchConfig } from "./types";

export interface SearchBarProps extends Omit<SearchConfig, "onChange"> {
  onChange: (value: string) => void;
  className?: string;
  inputRef?: React.RefObject<HTMLInputElement>;
  isSearching?: boolean;
}

/**
 * SearchBar component
 * Displays search input with keyboard shortcut indicator
 */
const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  (
    {
      placeholder,
      value,
      onChange,
      shortcut,
      className,
      inputRef,
      isSearching = false,
      suggestions,
      showAdvanced = false,
    },
    ref
  ) => {
    const handleClear = () => {
      onChange("");
      inputRef?.current?.focus();
    };

    return (
      <div className={cn("relative w-full max-w-md", className)}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={ref || inputRef}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={shortcut ? `${placeholder} (${shortcut})` : placeholder}
            className={cn(
              "w-full rounded-lg border border-border bg-background px-10 py-2 text-sm",
              "placeholder:text-muted-foreground",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
              className
            )}
            disabled={isSearching}
          />
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {isSearching && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            {value && !isSearching && (
              <button
                onClick={handleClear}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        {/* Suggestions dropdown can be added here if needed */}
      </div>
    );
  }
);

SearchBar.displayName = "SearchBar";

export default SearchBar;


















