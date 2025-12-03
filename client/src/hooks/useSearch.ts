/**
 * useSearch Hook
 * Handles search logic with debouncing and keyboard shortcuts
 * Separation of concerns: Business logic separated from UI
 */

import { useState, useEffect, useCallback, useRef } from "react";

export interface UseSearchOptions {
  initialValue?: string;
  debounceMs?: number;
  onSearch?: (query: string) => void;
  shortcut?: string; // Keyboard shortcut key
  enabled?: boolean;
}

export interface UseSearchReturn {
  query: string;
  setQuery: (value: string) => void;
  isSearching: boolean;
  clearSearch: () => void;
  inputRef: React.RefObject<HTMLInputElement>;
}

/**
 * Custom hook for search functionality
 * Handles debouncing, keyboard shortcuts, and search state
 */
export function useSearch({
  initialValue = "",
  debounceMs = 300,
  onSearch,
  shortcut,
  enabled = true,
}: UseSearchOptions = {}): UseSearchReturn {
  const [query, setQueryState] = useState(initialValue);
  const [isSearching, setIsSearching] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Debounced search
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (query !== initialValue && onSearch) {
      setIsSearching(true);
      debounceTimerRef.current = setTimeout(() => {
        onSearch(query);
        setIsSearching(false);
      }, debounceMs);
    } else {
      setIsSearching(false);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, debounceMs, onSearch, initialValue]);

  // Keyboard shortcut handler
  useEffect(() => {
    if (!enabled || !shortcut) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if shortcut key is pressed and no input is focused
      if (
        event.key === shortcut &&
        !(event.target instanceof HTMLInputElement) &&
        !(event.target instanceof HTMLTextAreaElement)
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcut, enabled]);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
  }, []);

  const clearSearch = useCallback(() => {
    setQueryState("");
    inputRef.current?.focus();
  }, []);

  return {
    query,
    setQuery,
    isSearching,
    clearSearch,
    // Expose ref for external use
    inputRef: inputRef as React.RefObject<HTMLInputElement>,
  };
}

