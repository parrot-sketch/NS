/**
 * Medical-Specific Types
 * Type definitions for medical inventory requirements
 */

/**
 * Temperature Range
 * For temperature-sensitive medications and supplies
 */
export interface TemperatureRange {
  min: number; // Minimum temperature in Celsius
  max: number; // Maximum temperature in Celsius
}

/**
 * Recall Status
 */
export type RecallStatus = "none" | "active" | "resolved";

/**
 * Medical Product Extensions
 * Additional fields for medical inventory compliance
 */
export interface MedicalProductExtensions {
  // GS1 Data
  gtin?: string; // Global Trade Item Number
  serialNumber?: string; // For high-value items
  
  // Medical-Specific Identifiers
  ndc?: string; // National Drug Code (pharmaceuticals)
  udi?: string; // Unique Device Identifier (medical devices)
  
  // Medical Flags
  isControlledSubstance: boolean;
  requiresRefrigeration: boolean;
  sterilizationRequired: boolean;
  
  // Temperature Tracking
  temperatureRange?: TemperatureRange;
  currentTemperature?: number;
  lastTemperatureCheck?: string;
  
  // Sterilization Tracking
  lastSterilizationDate?: string;
  sterilizationExpiryDate?: string;
  sterilizationMethod?: string;
  
  // Patient & Case Tracking
  patientCaseIds?: string[]; // Which patients used this item
  
  // Recall Management
  recallStatus: RecallStatus;
  recallReason?: string;
  recallDate?: string;
  recallNotificationDate?: string;
  
  // Compliance
  deaNumber?: string; // For controlled substances
  deaSchedule?: string;
  fdaApprovalNumber?: string;
  manufacturerLotNumber?: string; // Separate from batchNumber
  
  // Additional Medical Metadata
  storageConditions?: string; // e.g., "Store at 2-8°C"
  handlingInstructions?: string;
  disposalInstructions?: string;
}

/**
 * Barcode Data
 * Parsed barcode information
 */
export interface BarcodeData {
  type: "CODE_128" | "QR_CODE" | "DATA_MATRIX" | "GS1" | "NDC" | "UDI";
  raw: string;
  gtin?: string;
  lotNumber?: string;
  expiryDate?: string;
  serialNumber?: string;
  ndc?: string;
  udi?: string;
}

/**
 * Expiration Alert Level
 */
export type ExpirationAlertLevel = "expired" | "warning" | "caution" | "good";

/**
 * Expiration Alert
 */
export interface ExpirationAlert {
  level: ExpirationAlertLevel;
  daysUntilExpiry: number;
  message: string;
  actionRequired: boolean;
}

/**
 * Calculate expiration alert
 */
export function calculateExpirationAlert(expiryDate?: string): ExpirationAlert | null {
  if (!expiryDate) return null;

  const expiry = new Date(expiryDate);
  const now = new Date();
  const daysUntilExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntilExpiry < 0) {
    return {
      level: "expired",
      daysUntilExpiry: Math.abs(daysUntilExpiry),
      message: "Product has expired and cannot be used",
      actionRequired: true,
    };
  }

  if (daysUntilExpiry <= 30) {
    return {
      level: "warning",
      daysUntilExpiry,
      message: `Product expires in ${daysUntilExpiry} days. Order replacement.`,
      actionRequired: true,
    };
  }

  if (daysUntilExpiry <= 90) {
    return {
      level: "caution",
      daysUntilExpiry,
      message: `Product expires in ${daysUntilExpiry} days. Monitor closely.`,
      actionRequired: false,
    };
  }

  return {
    level: "good",
    daysUntilExpiry,
    message: "Product is within safe expiration range",
    actionRequired: false,
  };
}











