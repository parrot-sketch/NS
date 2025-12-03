import type { Config } from "tailwindcss";
import { createThemes } from "tw-colors";
import { generateShadeScale, generateDarkOptimizedScale } from "./src/lib/utils/colors";

/**
 * Vibrant Dark Theme Palette
 * Enhanced with vibrant accents while maintaining sophistication
 */
const darkColorPalette = {
  // Primary - Deep Space Blue (vibrant, professional)
  deepSpaceBlue: "#003049",
  // Secondary - Enhanced Ultra Violet with blue tones
  ultraViolet: "#4a4e69",
  // Accent - Vivid Tangerine (vibrant, energetic accent)
  vividTangerine: "#f77f00",
  // Accent Alt - Sunflower Gold (warm, bright highlight)
  sunflowerGold: "#fcbf49",
  // Background - Deep Space Blue (darker variant for depth)
  spaceCadet: "#001a26",
  isabelline: "#f2e9e4",
  // Success - Vibrant green-blue
  success: "#4ecdc4",
  successAlt: "#7d8b7d",
  // Warning - Vivid Tangerine (energetic)
  warning: "#f77f00",
  warningAlt: "#fcbf49",
  // Error - Flag Red (bold, clear)
  error: "#d62828",
  // Info - Deep Space Blue variant
  info: "#003049",
} as const;

/**
 * Light Theme Color Palette - Vibrant & Fancy
 * White background with vibrant accent colors
 */
const lightColorPalette = {
  // Primary - Dark Teal (professional, sophisticated)
  darkTeal: "#005f73",
  // Secondary - Dark Cyan (vibrant, energetic)
  darkCyan: "#0a9396",
  // Accent - Pearl Aqua (fresh, vibrant accent)
  pearlAqua: "#94d2bd",
  // Background - White (clean, modern)
  white: "#ffffff",
  // Vanilla Custard (warm, creamy accent)
  vanillaCustard: "#e9d8a6",
  // Warning - Golden Orange (warm, inviting)
  goldenOrange: "#ee9b00",
  // Warning Alt - Burnt Caramel (deeper orange)
  burntCaramel: "#ca6702",
  // Error - Brown Red (bold, clear)
  brownRed: "#9b2226",
  // Error Alt - Oxidized Iron (deeper red)
  oxidizedIron: "#ae2012",
  // Rusty Spice (vibrant accent)
  rustySpice: "#bb3e03",
  // Text - Ink Black (excellent contrast)
  inkBlack: "#001219",
  // Success - Pearl Aqua (fresh success)
  success: "#94d2bd",
  successAlt: "#0a9396",
  // Info - Dark Teal
  info: "#005f73",
  // Muted text - Lighter teal
  mutedForeground: "#4a6b6f",
} as const;

/**
 * Complementary Accent Palette (Crimson & Teal)
 * Used as a subtle top layer for interactions, icons, breadcrumbs and highlights.
 * These sit on top of the soft lavender shell without overpowering it.
 */
const complementaryPalette = {
  crimsonViolet: "#5f0f40",
  deepCrimson: "#9a031e",
  princetonOrange: "#fb8b24",
  autumnLeaf: "#e36414",
  darkTeal: "#0f4c5c",
} as const;

/**
 * Base Color Names
 * Define which colors from our palette to use
 */
const baseColors = [
  "primary",
  "secondary",
  "success",
  "successAlt",
  "warning",
  "warningAlt",
  "error",
  "accent",
  "accentAlt",
  "info",
] as const;

/**
 * Color Mapping for Dark Theme - Vibrant & Enhanced
 * Maps semantic names to actual palette colors with vibrant accents
 */
const darkColorMapping: Record<string, string> = {
  // Primary uses Deep Space Blue - vibrant, professional
  primary: darkColorPalette.deepSpaceBlue,
  // Secondary uses Ultra Violet for contrast
  secondary: darkColorPalette.ultraViolet,
  success: darkColorPalette.success,
  successAlt: darkColorPalette.successAlt,
  // Warning uses Vivid Tangerine - vibrant and energetic
  warning: darkColorPalette.warning,
  warningAlt: darkColorPalette.warningAlt,
  // Error uses Flag Red - bold and clear
  error: darkColorPalette.error,
  // Accent uses Vivid Tangerine - vibrant accent color
  accent: darkColorPalette.vividTangerine,
  accentAlt: darkColorPalette.sunflowerGold,
  info: darkColorPalette.info,
};

/**
 * Color Mapping for Light Theme - Vibrant & Fancy
 * Maps semantic names to new vibrant light theme palette
 */
const lightColorMapping: Record<string, string> = {
  // Primary uses Dark Teal - professional and sophisticated
  primary: lightColorPalette.darkTeal,
  // Secondary uses Dark Cyan for vibrant contrast
  secondary: lightColorPalette.darkCyan,
  success: lightColorPalette.success,
  successAlt: lightColorPalette.successAlt,
  // Warning uses Golden Orange - warm and inviting
  warning: lightColorPalette.goldenOrange,
  warningAlt: lightColorPalette.burntCaramel,
  // Error uses Brown Red - bold and clear
  error: lightColorPalette.brownRed,
  // Accent uses Pearl Aqua - fresh, vibrant accent
  accent: lightColorPalette.pearlAqua,
  accentAlt: lightColorPalette.darkCyan,
  info: lightColorPalette.info,
};

/**
 * Shade Mapping
 * Maps color shades for theme inversion
 * Light theme: uses shades as-is
 * Dark theme: inverts shades for better contrast
 */
const shadeMapping = {
  "50": "50",
  "100": "100",
  "200": "200",
  "300": "300",
  "400": "400",
  "500": "500",
  "600": "600",
  "700": "700",
  "800": "800",
  "900": "900",
  "950": "950",
} as const;

const darkShadeMapping = {
  "50": "950", // Lightest in light = darkest in dark
  "100": "900",
  "200": "800",
  "300": "700",
  "400": "600",
  "500": "500", // Middle stays the same
  "600": "400",
  "700": "300",
  "800": "200",
  "900": "100",
  "950": "50", // Darkest in light = lightest in dark
} as const;

type ShadeKey = keyof typeof shadeMapping;

/**
 * Generate Theme Object
 * Creates a theme object with color scales and semantic colors
 * @param invert - Whether to invert shades for dark theme
 * @returns Complete theme object
 */
const generateThemeObject = (isDark = false) => {
  const mapping = isDark ? darkShadeMapping : shadeMapping;
  const colorMap = isDark ? darkColorMapping : lightColorMapping;
  const palette = isDark ? darkColorPalette : lightColorPalette;

  const theme: Record<string, any> = {};

  // Generate color scales for each base color
  baseColors.forEach((colorName) => {
    const baseColor = colorMap[colorName];
    const colorScale = isDark
      ? generateDarkOptimizedScale(baseColor)
      : generateShadeScale(baseColor);

    theme[colorName] = {};
    Object.entries(mapping).forEach(([key, value]) => {
      const shadeKey = key as ShadeKey;
      const sourceShade = value as ShadeKey;
      theme[colorName][shadeKey] = colorScale[sourceShade];
    });
  });

  // Add semantic colors
  if (isDark) {
    // Dark theme (vibrant with deep space blue base)
    theme.white = darkColorPalette.spaceCadet;
    theme.black = darkColorPalette.isabelline;
    theme.background = darkColorPalette.spaceCadet;
    theme.foreground = "#f2e9e4";
    theme.card = "#001f2e"; // Slightly lighter than background
    theme["card-foreground"] = "#f2e9e4";
    theme.popover = "#001f2e";
    theme["popover-foreground"] = "#f2e9e4";
    theme.muted = "#002837"; // Muted deep blue
    theme["muted-foreground"] = "#9a8c98";
    theme.accent = darkColorPalette.vividTangerine; // Vibrant tangerine accent
    theme["accent-foreground"] = "#ffffff";
    theme.border = "#003049"; // Deep space blue border
    theme.input = "#003049";
    theme.ring = darkColorPalette.vividTangerine; // Vibrant tangerine for focus rings
    theme.destructive = darkColorPalette.error;
    theme["destructive-foreground"] = "#ffffff";
  } else {
    // Light theme (white background with vibrant accents)
    theme.white = "#ffffff";
    theme.black = lightColorPalette.inkBlack;
    theme.background = "#ffffff"; // Clean white background
    theme.foreground = lightColorPalette.inkBlack; // Ink black for excellent contrast
    theme.card = "#ffffff";
    theme["card-foreground"] = lightColorPalette.inkBlack;
    theme.popover = "#ffffff";
    theme["popover-foreground"] = lightColorPalette.inkBlack;
    theme.muted = "#f8f9fa"; // Very light gray tint
    theme["muted-foreground"] = lightColorPalette.mutedForeground; // Muted teal
    theme.accent = lightColorPalette.pearlAqua; // Fresh pearl aqua accent
    theme["accent-foreground"] = lightColorPalette.inkBlack;
    theme.border = "#e5e7eb"; // Light gray border
    theme.input = "#e5e7eb";
    theme.ring = lightColorPalette.darkCyan; // Dark cyan for focus rings
    theme.destructive = lightColorPalette.brownRed;
    theme["destructive-foreground"] = "#ffffff"; // White text on red
  }

  return theme;
};

/**
 * Generate Themes
 * Creates both light and dark theme objects
 */
const themes = {
  light: generateThemeObject(false), // Light theme with new vibrant palette
  dark: generateThemeObject(true), // Dark theme with lavender palette
};

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Complementary accent palette for interactive states and iconography
        complementary: {
          crimson: complementaryPalette.crimsonViolet,
          "deep-crimson": complementaryPalette.deepCrimson,
          orange: complementaryPalette.princetonOrange,
          autumn: complementaryPalette.autumnLeaf,
          teal: complementaryPalette.darkTeal,
        },
        "crimson-violet": complementaryPalette.crimsonViolet,
        "deep-crimson": complementaryPalette.deepCrimson,
        "princeton-orange": complementaryPalette.princetonOrange,
        "autumn-leaf": complementaryPalette.autumnLeaf,
        // Light theme colors - Vibrant palette
        "ink-black": lightColorPalette.inkBlack,
        "dark-teal": lightColorPalette.darkTeal,
        "dark-cyan": lightColorPalette.darkCyan,
        "pearl-aqua": lightColorPalette.pearlAqua,
        "vanilla-custard": lightColorPalette.vanillaCustard,
        "golden-orange": lightColorPalette.goldenOrange,
        "burnt-caramel": lightColorPalette.burntCaramel,
        "rusty-spice": lightColorPalette.rustySpice,
        "oxidized-iron": lightColorPalette.oxidizedIron,
        "brown-red": lightColorPalette.brownRed,
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      spacing: {
        "18": "4.5rem",
        "88": "22rem",
        "128": "32rem",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        "soft": "0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)",
        "medium": "0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        // Vibrant glow effects with new color palette
        "glow-primary": `0 0 20px ${darkColorPalette.deepSpaceBlue}40`,
        "glow-accent": `0 0 15px ${darkColorPalette.vividTangerine}50`,
        "glow-gold": `0 0 15px ${darkColorPalette.sunflowerGold}40`,
        "glow-success": `0 0 15px ${darkColorPalette.success}30`,
        "glow-warning": `0 0 15px ${darkColorPalette.warning}50`,
        "glow-error": `0 0 15px ${darkColorPalette.error}50`,
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        // Vibrant gradients using new color palette
        "gradient-primary": `linear-gradient(135deg, ${darkColorPalette.deepSpaceBlue}20, ${darkColorPalette.vividTangerine}20)`,
        "gradient-accent": `linear-gradient(135deg, ${darkColorPalette.vividTangerine}30, ${darkColorPalette.sunflowerGold}30)`,
        "gradient-success": `linear-gradient(135deg, ${darkColorPalette.success}20, ${darkColorPalette.successAlt}20)`,
        "gradient-sunset": `linear-gradient(135deg, ${lightColorPalette.goldenOrange}, ${lightColorPalette.burntCaramel})`,
        "gradient-ocean": `linear-gradient(135deg, ${lightColorPalette.darkTeal}, ${lightColorPalette.darkCyan})`,
        "gradient-warm": `linear-gradient(135deg, ${lightColorPalette.vanillaCustard}, rgba(238, 155, 0, 0.4))`,
        // Fancy interactive gradients
        "gradient-interaction-crimson": `linear-gradient(135deg, ${complementaryPalette.crimsonViolet}, ${lightColorPalette.brownRed})`,
        "gradient-interaction-sunset": `linear-gradient(135deg, ${lightColorPalette.goldenOrange}, ${lightColorPalette.burntCaramel})`,
        "gradient-interaction-ocean": `linear-gradient(135deg, ${lightColorPalette.darkTeal}, ${darkColorPalette.deepSpaceBlue})`,
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideDown: {
          "0%": { transform: "translateY(-10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        glow: {
          "0%": { boxShadow: `0 0 5px ${darkColorPalette.vividTangerine}30` },
          "100%": { boxShadow: `0 0 20px ${darkColorPalette.vividTangerine}70` },
        },
      },
    },
  },
  plugins: [createThemes(themes), require("@tailwindcss/typography")],
};

export default config;
