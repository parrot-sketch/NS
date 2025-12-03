/**
 * useVendorForm Hook
 * Encapsulates vendor form state, validation, and submission logic
 */

"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateVendorData, VendorFormValues, VendorContactPerson, VendorAddress } from "../types/vendor";
import { vendorService } from "../services/vendorService";

export interface UseVendorFormOptions {
  vendorId?: string;
  onSuccess?: () => void;
}

const defaultAddress: VendorAddress = {
  attention: "",
  country: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  zipCode: "",
  phone: "",
  fax: "",
};

const defaultContact: VendorContactPerson = {
  salutation: "Mr.",
  firstName: "",
  lastName: "",
  email: "",
  workPhone: "",
  mobile: "",
};

const defaultValues: VendorFormValues = {
  salutation: "Mr.",
  firstName: "",
  lastName: "",
  companyName: "",
  displayName: "",
  email: "",
  workPhone: "",
  mobilePhone: "",
  vendorLanguage: "English",
  taxRate: "",
  companyId: "",
  currency: "USD",
  paymentTerms: "Due on Receipt",
  enablePortal: false,
  billingAddress: { ...defaultAddress },
  shippingAddress: { ...defaultAddress },
  contactPersons: [],
  remarks: "",
  reportingTags: [],
};

export function useVendorForm({ vendorId, onSuccess }: UseVendorFormOptions = {}) {
  const router = useRouter();
  const [values, setValues] = useState<VendorFormValues>(defaultValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setValue = useCallback(<K extends keyof VendorFormValues>(field: K, value: VendorFormValues[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }, []);

  const setAddressValue = useCallback(
    (type: "billingAddress" | "shippingAddress", field: keyof VendorAddress, value: string) => {
      setValues((prev) => ({
        ...prev,
        [type]: {
          ...prev[type],
          [field]: value,
        },
      }));
    },
    []
  );

  const addContactPerson = useCallback(() => {
    setValues((prev) => ({
      ...prev,
      contactPersons: [...prev.contactPersons, { ...defaultContact }],
    }));
  }, []);

  const updateContactPerson = useCallback((index: number, field: keyof VendorContactPerson, value: string) => {
    setValues((prev) => ({
      ...prev,
      contactPersons: prev.contactPersons.map((person, idx) =>
        idx === index ? { ...person, [field]: value } : person
      ),
    }));
  }, []);

  const removeContactPerson = useCallback((index: number) => {
    setValues((prev) => ({
      ...prev,
      contactPersons: prev.contactPersons.filter((_, idx) => idx !== index),
    }));
  }, []);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!values.displayName.trim()) {
      newErrors.displayName = "Display name is required";
    }

    if (!values.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      newErrors.email = "Enter a valid email address";
    }

    if (!values.currency) {
      newErrors.currency = "Currency is required";
    }

    if (!values.paymentTerms) {
      newErrors.paymentTerms = "Payment terms are required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [values]);

  const mapToApi = useCallback((): CreateVendorData => {
    return {
      salutation: values.salutation,
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      companyName: values.companyName.trim(),
      displayName: values.displayName.trim(),
      email: values.email.trim(),
      workPhone: values.workPhone.trim() || undefined,
      mobilePhone: values.mobilePhone.trim() || undefined,
      vendorLanguage: values.vendorLanguage,
      taxRate: values.taxRate || undefined,
      companyId: values.companyId || undefined,
      currency: values.currency,
      paymentTerms: values.paymentTerms,
      enablePortal: values.enablePortal,
      billingAddress: values.billingAddress,
      shippingAddress: values.shippingAddress,
      contactPersons: values.contactPersons.length ? values.contactPersons : undefined,
      remarks: values.remarks || undefined,
      reportingTags: values.reportingTags.length ? values.reportingTags : undefined,
    };
  }, [values]);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!validate()) return;

      setIsSubmitting(true);
      try {
        const payload = mapToApi();

        if (vendorId) {
          // TODO: add update call when endpoint is available
          await vendorService.createVendor(payload);
        } else {
          await vendorService.createVendor(payload);
        }

        onSuccess?.();
        router.push("/purchases/vendors");
      } catch (error) {
        console.error("Failed to save vendor", error);
        setErrors((prev) => ({
          ...prev,
          general: error instanceof Error ? error.message : "Failed to save vendor",
        }));
      } finally {
        setIsSubmitting(false);
      }
    },
    [mapToApi, onSuccess, router, validate, vendorId]
  );

  const generalError = errors.general;

  return {
    values,
    setValue,
    setAddressValue,
    addContactPerson,
    updateContactPerson,
    removeContactPerson,
    handleSubmit,
    isSubmitting,
    errors,
    generalError,
  };
}


















