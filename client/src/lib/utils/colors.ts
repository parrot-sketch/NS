/**
 * Color Utility Functions
 * Functions for generating color shade scales and manipulating colors
 */

/**
 * Convert hex to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

/**
 * Convert RGB to hex
 */
function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * Lighten a color by a percentage
 */
function lighten(color: string, percent: number): string {
  const rgb = hexToRgb(color);
  if (!rgb) return color;

  const factor = percent / 100;
  const r = Math.round(rgb.r + (255 - rgb.r) * factor);
  const g = Math.round(rgb.g + (255 - rgb.g) * factor);
  const b = Math.round(rgb.b + (255 - rgb.b) * factor);

  return rgbToHex(Math.min(255, r), Math.min(255, g), Math.min(255, b));
}

/**
 * Darken a color by a percentage
 */
function darken(color: string, percent: number): string {
  const rgb = hexToRgb(color);
  if (!rgb) return color;

  const factor = percent / 100;
  const r = Math.round(rgb.r * (1 - factor));
  const g = Math.round(rgb.g * (1 - factor));
  const b = Math.round(rgb.b * (1 - factor));

  return rgbToHex(Math.max(0, r), Math.max(0, g), Math.max(0, b));
}

/**
 * Generate a full shade scale from a base color
 * Creates shades from 50 (lightest) to 950 (darkest)
 */
export function generateShadeScale(baseColor: string): Record<string, string> {
  // Remove alpha if present
  const cleanColor = baseColor.replace(/ff$/, "");

  return {
    50: lighten(cleanColor, 90),
    100: lighten(cleanColor, 75),
    200: lighten(cleanColor, 60),
    300: lighten(cleanColor, 45),
    400: lighten(cleanColor, 30),
    500: cleanColor, // Base color
    600: darken(cleanColor, 15),
    700: darken(cleanColor, 30),
    800: darken(cleanColor, 45),
    900: darken(cleanColor, 60),
    950: darken(cleanColor, 75),
  };
}

/**
 * Generate a sophisticated shade scale optimized for dark backgrounds
 * Uses more subtle variations for better contrast on dark themes
 */
export function generateDarkOptimizedScale(
  baseColor: string
): Record<string, string> {
  const cleanColor = baseColor.replace(/ff$/, "");

  return {
    50: lighten(cleanColor, 85), // Very subtle light tint
    100: lighten(cleanColor, 70),
    200: lighten(cleanColor, 55),
    300: lighten(cleanColor, 40),
    400: lighten(cleanColor, 25),
    500: cleanColor,
    600: darken(cleanColor, 10),
    700: darken(cleanColor, 25),
    800: darken(cleanColor, 40),
    900: darken(cleanColor, 55),
    950: darken(cleanColor, 70), // Very dark, almost black with color tint
  };
}

