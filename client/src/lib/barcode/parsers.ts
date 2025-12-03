/**
 * Barcode Parsers
 * Parsing logic for different barcode types (GS1, NDC, UDI)
 * Separation of concerns: Pure parsing logic, no UI
 */

import type { BarcodeData } from "@/features/items/types/medical";

/**
 * Parse GS1 barcode
 * GS1 barcodes contain Application Identifiers (AI) with structured data
 */
export function parseGS1Barcode(raw: string): BarcodeData {
  const data: BarcodeData = {
    type: "GS1",
    raw,
  };

  // GS1 Application Identifiers
  // AI 01 = GTIN
  // AI 10 = Batch/Lot number
  // AI 17 = Expiry date (YYMMDD)
  // AI 21 = Serial number

  // Extract GTIN (AI 01) - 14 digits
  const gtinMatch = raw.match(/^01(\d{14})/);
  if (gtinMatch) {
    data.gtin = gtinMatch[1];
  }

  // Extract Batch/Lot (AI 10) - variable length, ends with FNC1 or next AI
  const lotMatch = raw.match(/10([^0-9]{1,20})/);
  if (lotMatch) {
    data.lotNumber = lotMatch[1].replace(/\x1D/g, ""); // Remove FNC1 character
  }

  // Extract Expiry Date (AI 17) - 6 digits YYMMDD
  const expiryMatch = raw.match(/17(\d{6})/);
  if (expiryMatch) {
    const expiryStr = expiryMatch[1];
    const year = 2000 + parseInt(expiryStr.substring(0, 2));
    const month = parseInt(expiryStr.substring(2, 4));
    const day = parseInt(expiryStr.substring(4, 6));
    data.expiryDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // Extract Serial Number (AI 21) - variable length
  const serialMatch = raw.match(/21([^0-9]{1,20})/);
  if (serialMatch) {
    data.serialNumber = serialMatch[1].replace(/\x1D/g, "");
  }

  return data;
}

/**
 * Parse NDC (National Drug Code)
 * Format: 5-4-2 or 5-3-2 or 4-4-2 (Labeler-Product-Package)
 */
export function parseNDCBarcode(raw: string): BarcodeData {
  const data: BarcodeData = {
    type: "NDC",
    raw,
    ndc: raw,
  };

  // Remove dashes and spaces
  const cleaned = raw.replace(/[-\s]/g, "");

  // NDC can be 10 or 11 digits
  if (cleaned.length === 10) {
    // Format: 5-4-1 or 4-4-2
    data.ndc = `${cleaned.substring(0, 5)}-${cleaned.substring(5, 9)}-${cleaned.substring(9)}`;
  } else if (cleaned.length === 11) {
    // Format: 5-4-2
    data.ndc = `${cleaned.substring(0, 5)}-${cleaned.substring(5, 9)}-${cleaned.substring(9)}`;
  }

  return data;
}

/**
 * Validate NDC format
 */
export function validateNDC(ndc: string): boolean {
  const cleaned = ndc.replace(/[-\s]/g, "");
  return /^\d{10,11}$/.test(cleaned);
}

/**
 * Parse UDI (Unique Device Identifier)
 * Format: Device Identifier (DI) + Production Identifier (PI)
 * DI format: GTIN or HIBCC or ICB
 */
export function parseUDIBarcode(raw: string): BarcodeData {
  const data: BarcodeData = {
    type: "UDI",
    raw,
    udi: raw,
  };

  // UDI typically starts with GTIN (01) or HIBCC (17) or ICB (21)
  // For GTIN-based UDI, extract the GTIN
  if (raw.startsWith("01")) {
    const gtinMatch = raw.match(/^01(\d{14})/);
    if (gtinMatch) {
      data.gtin = gtinMatch[1];
    }

    // Extract lot number (10)
    const lotMatch = raw.match(/10([^0-9]{1,20})/);
    if (lotMatch) {
      data.lotNumber = lotMatch[1].replace(/\x1D/g, "");
    }

    // Extract serial number (21)
    const serialMatch = raw.match(/21([^0-9]{1,20})/);
    if (serialMatch) {
      data.serialNumber = serialMatch[1].replace(/\x1D/g, "");
    }

    // Extract expiry date (17)
    const expiryMatch = raw.match(/17(\d{6})/);
    if (expiryMatch) {
      const expiryStr = expiryMatch[1];
      const year = 2000 + parseInt(expiryStr.substring(0, 2));
      const month = parseInt(expiryStr.substring(2, 4));
      const day = parseInt(expiryStr.substring(4, 6));
      data.expiryDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return data;
}

/**
 * Auto-detect and parse barcode
 * Tries to identify barcode type and parse accordingly
 */
export function parseBarcode(raw: string): BarcodeData {
  // Try GS1 format (starts with AI like 01, 10, 17, 21)
  if (raw.match(/^(01|10|17|21)/)) {
    return parseGS1Barcode(raw);
  }

  // Try NDC format (10-11 digits, may have dashes)
  const cleaned = raw.replace(/[-\s]/g, "");
  if (/^\d{10,11}$/.test(cleaned)) {
    return parseNDCBarcode(raw);
  }

  // Try UDI format (starts with 01, 17, or 21)
  if (raw.startsWith("01") || raw.startsWith("17") || raw.startsWith("21")) {
    return parseUDIBarcode(raw);
  }

  // Default: return as-is with CODE_128 type
  return {
    type: "CODE_128",
    raw,
  };
}

