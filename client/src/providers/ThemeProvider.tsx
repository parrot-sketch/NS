"use client";

import { useEffect, useState, ReactNode, createContext, useContext } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setLightTheme: () => void;
  setDarkTheme: () => void;
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
}

/**
 * ThemeProvider Component
 * Manages theme state and applies theme classes to the HTML element
 * Defaults to dark theme (current lavender design)
 */
export function ThemeProvider({
  children,
  defaultTheme = "dark",
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(defaultTheme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check for saved theme preference or use default
    const savedTheme = localStorage.getItem("theme") as Theme | null;
    const initialTheme = savedTheme || defaultTheme;
    setTheme(initialTheme);
    // Apply theme immediately on mount
    applyTheme(initialTheme);
  }, [defaultTheme]);

  // Apply theme on initial render (before React hydration)
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as Theme | null;
    const initialTheme = savedTheme || defaultTheme;
    applyTheme(initialTheme);
  }, []);

  const applyTheme = (newTheme: Theme) => {
    const root = document.documentElement;
    // Remove both theme classes and dark class
    root.classList.remove("theme-light", "theme-dark", "dark");
    // Add the appropriate theme class
    root.classList.add(`theme-${newTheme}`);
    // Also add dark class for Tailwind's dark mode if needed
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

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setLightTheme,
        setDarkTheme,
        mounted,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Hook to access theme context
 * Falls back to useTheme hook if context is not available
 */
export function useThemeContext() {
  const context = useContext(ThemeContext);
  return context;
}

