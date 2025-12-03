/**
 * Vendor Types
 * Shared types for the Purchases/Vendors module
 */

export type Salutation = "Mr." | "Ms." | "Mrs." | "Dr." | "Prof." | "Mx.";

export interface VendorAddress {
  attention?: string;
  country?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  phone?: string;
  fax?: string;
}

export interface VendorContactPerson {
  salutation?: Salutation;
  firstName: string;
  lastName: string;
  email?: string;
  workPhone?: string;
  mobile?: string;
}

export interface VendorFormValues {
  salutation: Salutation;
  firstName: string;
  lastName: string;
  companyName: string;
  displayName: string;
  email: string;
  workPhone: string;
  mobilePhone: string;
  vendorLanguage: string;

  taxRate: string;
  companyId: string;
  currency: string;
  paymentTerms: string;
  enablePortal: boolean;

  billingAddress: VendorAddress;
  shippingAddress: VendorAddress;

  contactPersons: VendorContactPerson[];
  remarks: string;
  reportingTags: string[];
}

export interface CreateVendorData {
  salutation: Salutation;
  firstName: string;
  lastName: string;
  companyName: string;
  displayName: string;
  email: string;
  workPhone?: string;
  mobilePhone?: string;
  vendorLanguage: string;
  taxRate?: string;
  companyId?: string;
  currency: string;
  paymentTerms: string;
  enablePortal?: boolean;
  billingAddress?: VendorAddress;
  shippingAddress?: VendorAddress;
  contactPersons?: VendorContactPerson[];
  remarks?: string;
  reportingTags?: string[];
}


















