/**
 * useTheme Hook
 * Hook for managing theme switching with tw-colors
 * Works with ThemeProvider to manage theme state
 */

import { useThemeContext } from "@/providers/ThemeProvider";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function useTheme() {
  // Try to use ThemeProvider context first
  const context = useThemeContext();
  
  // If context is available, use it
  if (context) {
    return context;
  }

  // Fallback: manage theme state directly (for components outside ThemeProvider)
  const [theme, setTheme] = useState<Theme>("dark"); // Default to dark (current lavender design)
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check for saved theme preference or default to dark
    const savedTheme = localStorage.getItem("theme") as Theme | null;
    const initialTheme = savedTheme || "dark"; // Default to dark theme
    setTheme(initialTheme);
    applyTheme(initialTheme);
  }, []);

  const applyTheme = (newTheme: Theme) => {
    const root = document.documentElement;
    root.classList.remove("theme-light", "theme-dark", "dark");
    root.classList.add(`theme-${newTheme}`);
    if (newTheme === "dark") {
      root.classList.add("dark");
    }
    localStorage.setItem("theme", newTheme);
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    applyTheme(newTheme);
  };

  const setLightTheme = () => {
    setTheme("light");
    applyTheme("light");
  };

  const setDarkTheme = () => {
    setTheme("dark");
    applyTheme("dark");
  };

  return {
    theme,
    toggleTheme,
    setLightTheme,
    setDarkTheme,
    mounted, // Useful for preventing hydration mismatches
  };
}

