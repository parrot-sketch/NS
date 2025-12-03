/**
 * Validation Schemas and Utilities
 * Form validation and data validation utilities
 */

// Simple validation helpers (can be replaced with Zod, Yup, etc. later)
export const validators = {
  required: (value: unknown): boolean => {
    if (typeof value === "string") return value.trim().length > 0;
    return value !== null && value !== undefined;
  },

  email: (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  minLength: (value: string, min: number): boolean => {
    return value.length >= min;
  },

  maxLength: (value: string, max: number): boolean => {
    return value.length <= max;
  },

  number: (value: unknown): boolean => {
    return typeof value === "number" && !isNaN(value);
  },

  positiveNumber: (value: number): boolean => {
    return value > 0;
  },

  min: (value: number, min: number): boolean => {
    return value >= min;
  },

  max: (value: number, max: number): boolean => {
    return value <= max;
  },

  date: (value: string): boolean => {
    const date = new Date(value);
    return !isNaN(date.getTime());
  },

  futureDate: (value: string): boolean => {
    const date = new Date(value);
    return date > new Date();
  },
};

export type ValidationRule = {
  validator: (value: unknown) => boolean;
  message: string;
};

export function validateField(
  value: unknown,
  rules: ValidationRule[]
): string | undefined {
  for (const rule of rules) {
    if (!rule.validator(value)) {
      return rule.message;
    }
  }
  return undefined;
}

