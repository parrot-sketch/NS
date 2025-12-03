/**
 * Enhanced ItemForm Component
 * Zoho-inspired comprehensive form with all sections
 * Separation of concerns: Pure UI component, logic in useItemForm hook
 */

"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ScanLine,
  Box,
  Layers,
  Ruler,
  Fingerprint,
  DollarSign,
  ShoppingBag,
  Boxes,
  Info,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useItemForm } from "../hooks/useItemForm";
import { PRODUCT_STATUSES } from "../constants";
import { useQuery } from "@tanstack/react-query";
import { referenceDataService } from "@/services/referenceDataService";
import { productService } from "@/services/productService";
import type { Product as CatalogProduct } from "@/types";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { itemService } from "@/services/itemService";
import type { ProductLookupResponse, ItemFormValues } from "../types/item";
import type { BarcodeData } from "../types/medical";
import { isAxiosError } from "axios";
import { ItemFormLookupSection } from "./ItemFormLookupSection";
import { ItemFormBasicDetailsSection } from "./ItemFormBasicDetailsSection";
import { ItemFormTypeSection } from "./ItemFormTypeSection";
import { ItemFormPhysicalSection } from "./ItemFormPhysicalSection";
import { ItemFormIdentificationSection } from "./ItemFormIdentificationSection";
import { ItemFormSalesSection } from "./ItemFormSalesSection";
import { ItemFormPurchaseSection } from "./ItemFormPurchaseSection";
import { ItemFormInventorySection } from "./ItemFormInventorySection";
import { ItemFormAdditionalSection } from "./ItemFormAdditionalSection";

export interface ItemFormProps {
  itemId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  initialValues?: Partial<ItemFormValues>;
}

type FormNavSection = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

/**
 * Enhanced ItemForm component
 * Matches Zoho's comprehensive form structure
 */
export default function ItemForm({
  itemId,
  onSuccess,
  onCancel,
  initialValues,
}: ItemFormProps) {
  const router = useRouter();

  const {
    values,
    errors,
    isSubmitting,
    isLoading,
    setValue,
    setValues,
    handleSubmit: handleSubmitBase,
    hasErrors,
  } = useItemForm({
    itemId,
    initialValues,
    onSuccess: () => {
      onSuccess?.();
    },
  });

  const isNew = !itemId;

  // Fetch reference data using React Query
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: brands = [], isLoading: brandsLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: () => referenceDataService.getBrands(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: manufacturers = [], isLoading: manufacturersLoading } = useQuery({
    queryKey: ["manufacturers"],
    queryFn: () => referenceDataService.getManufacturers(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: units = [], isLoading: unitsLoading } = useQuery({
    queryKey: ["units"],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  // Choose a sensible default unit (prefer PCS, then any COUNT unit, then first unit)
  const defaultUnitCode = useMemo(() => {
    if (!units || units.length === 0) return "";
    const byCode = units.find((u) => u.code === "PCS");
    if (byCode) return byCode.code || byCode.name;
    const countUnit = units.find((u) => u.type === "COUNT");
    if (countUnit) return countUnit.code || countUnit.name;
    const first = units[0];
    return first.code || first.name;
  }, [units]);

  // Prefill unit for new items when user hasn't chosen anything yet
  useEffect(() => {
    if (isNew && !values.unit && defaultUnitCode) {
      setValue("unit", defaultUnitCode as any);
    }
  }, [isNew, values.unit, defaultUnitCode, setValue]);

  // Fetch accounts by type for dropdowns
  const { data: revenueAccounts = [], isLoading: revenueAccountsLoading } = useQuery({
    queryKey: ["accounts", "by-type", "REVENUE"],
    queryFn: async () => {
      const { accountService, AccountType } = await import("@/services/accountService");
      return accountService.getAccountsByType(AccountType.REVENUE);
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: expenseAccounts = [], isLoading: expenseAccountsLoading } = useQuery({
    queryKey: ["accounts", "by-type", "EXPENSE"],
    queryFn: async () => {
      const { accountService, AccountType } = await import("@/services/accountService");
      return accountService.getAccountsByType(AccountType.EXPENSE);
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: assetAccounts = [], isLoading: assetAccountsLoading } = useQuery({
    queryKey: ["accounts", "by-type", "ASSET"],
    queryFn: async () => {
      const { accountService, AccountType } = await import("@/services/accountService");
      return accountService.getAccountsByType(AccountType.ASSET);
    },
    staleTime: 5 * 60 * 1000,
  });

  // Auto-select default accounts if not set and accounts are loaded
  useEffect(() => {
    if (!itemId && revenueAccounts.length > 0 && expenseAccounts.length > 0 && assetAccounts.length > 0) {
      // Auto-select default accounts if form is empty
      if (!values.salesAccount) {
        const defaultSalesAccount = revenueAccounts.find((a) => a.code === "4000") || revenueAccounts[0];
        if (defaultSalesAccount) setValue("salesAccount", defaultSalesAccount.id);
      }
      if (!values.purchaseAccount) {
        const defaultPurchaseAccount = expenseAccounts.find((a) => a.code === "5100") || expenseAccounts[0];
        if (defaultPurchaseAccount) setValue("purchaseAccount", defaultPurchaseAccount.id);
      }
      if (!values.inventoryAccount) {
        const defaultInventoryAccount = assetAccounts.find((a) => a.code === "1200") || 
          assetAccounts.find((a) => a.code?.startsWith("12")) || 
          assetAccounts[0];
        if (defaultInventoryAccount) setValue("inventoryAccount", defaultInventoryAccount.id);
      }
    }
  }, [revenueAccounts, expenseAccounts, assetAccounts, itemId, values.salesAccount, values.purchaseAccount, values.inventoryAccount, setValue]);

  // Map category name to ProductCategory enum
  const mapCategoryToEnum = (categoryName: string): string => {
    const mapping: Record<string, string> = {
      "Medication": "MEDICATION",
      "Medical Device": "MEDICAL_DEVICE",
      "Consumable": "CONSUMABLE",
      "Equipment": "EQUIPMENT",
      "Supply": "SUPPLY",
      "Diagnostic": "MEDICAL_DEVICE",
      "Surgical": "EQUIPMENT",
      "Personal Protective Equipment": "SUPPLY",
      "Laboratory": "EQUIPMENT",
      "Emergency": "SUPPLY",
    };
    return mapping[categoryName] || "OTHER";
  };

  // Helper to find category by name
  const findCategoryById = (categoryId: string) => {
    return categories.find((c) => c.id === categoryId);
  };

  // Helper to find brand by name
  const findBrandByName = (brandName: string) => {
    return brands.find((b) => b.name === brandName);
  };

  // Helper to find manufacturer by name
  const findManufacturerByName = (manufacturerName: string) => {
    return manufacturers.find((m) => m.name === manufacturerName);
  };

  // Helper to find unit by code/name
  const findUnitByCode = (unitCode: string) => {
    return units.find((u) => u.code === unitCode || u.name === unitCode);
  };

  // Fetch product catalog (KEMSA + any manually created products)
  const { data: catalogProductsRaw = [], isLoading: catalogLoading } = useQuery({
    queryKey: ["catalog-products", { limit: 100 }],
    queryFn: async () => {
      const response = await productService.getProducts({ limit: 100 });

      if (response && typeof response === "object") {
        // PaginatedResponse<Product>
        if ("data" in response && Array.isArray((response as any).data)) {
          return (response as any).data;
        }
        // Legacy list response { items: [...] }
        if ("items" in response && Array.isArray((response as any).items)) {
          return (response as any).items;
        }
      }

      return [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const catalogProducts = useMemo(
    () => catalogProductsRaw as CatalogProduct[],
    [catalogProductsRaw]
  );

  // When a product is chosen from the catalog while creating a new item,
  // remember it so we can guide the user toward editing inventory instead
  // of unintentionally creating a duplicate product.
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState<string | null>(null);
  const selectedCatalogProduct = useMemo(
    () => catalogProducts.find((p) => p.id === selectedCatalogProductId) || null,
    [catalogProducts, selectedCatalogProductId]
  );

  // Enhanced submit handler that enriches data with reference data IDs
  // Note: The actual ID resolution happens in useItemForm hook now
  const handleSubmit = handleSubmitBase;

  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<
    "idle" | "searching" | "matched" | "not-found" | "error"
  >("idle");
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [matchedProduct, setMatchedProduct] = useState<ProductLookupResponse | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const formId = useMemo(
    () => (itemId ? `item-form-${itemId}` : "item-form-new"),
    [itemId]
  );

  const formSections = useMemo<FormNavSection[]>(() => {
    const baseSections: FormNavSection[] = [
      {
        id: "section-lookup",
        label: "Quick Lookup",
        description: "Scan or lookup item",
        icon: ScanLine,
      },
      {
        id: "section-type",
        label: "Type",
        description: "Choose goods or service",
        icon: Box,
      },
      {
        id: "section-basics",
        label: "Basic Details",
        description: "Name, SKU, and unit",
        icon: Layers,
      },
    ];

    const goodsSections: FormNavSection[] =
      values.type === "GOODS"
        ? [
            {
              id: "section-physical",
              label: "Physical Specs",
              description: "Dimensions & weight",
              icon: Ruler,
            },
          ]
        : [];

    return [
      ...baseSections,
      ...goodsSections,
      {
        id: "section-identification",
        label: "Identification",
        description: "Barcodes & metadata",
        icon: Fingerprint,
      },
      {
        id: "section-sales",
        label: "Sales",
        description: "Selling info & taxes",
        icon: DollarSign,
      },
      {
        id: "section-purchase",
        label: "Purchasing",
        description: "Vendor & cost data",
        icon: ShoppingBag,
      },
      {
        id: "section-inventory",
        label: "Inventory",
        description: "Tracking & thresholds",
        icon: Boxes,
      },
      {
        id: "section-additional",
        label: "Additional",
        description: "Status & lifecycle",
        icon: Info,
      },
    ];
  }, [values.type]);

  const [activeSection, setActiveSection] = useState<string>(
    formSections[0]?.id ?? "section-type"
  );

  useEffect(() => {
    if (formSections.length && !formSections.find((section) => section.id === activeSection)) {
      setActiveSection(formSections[0].id);
    }
  }, [formSections, activeSection]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visibleEntry?.target?.id) {
          setActiveSection(visibleEntry.target.id);
        }
      },
      {
        rootMargin: "-45% 0px -45% 0px",
        threshold: [0.1, 0.25, 0.5],
      }
    );

    formSections.forEach((section) => {
      const element = sectionRefs.current[section.id];
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [formSections]);

  const registerSectionRef = useCallback(
    (id: string) => (node: HTMLElement | null) => {
      sectionRefs.current[id] = node;
    },
    []
  );

  const scrollToSection = useCallback((id: string) => {
    const element = sectionRefs.current[id];
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Prefill helper when selecting from product catalog
  const handleCatalogProductSelect = useCallback(
    (productId: string) => {
      const product = catalogProducts.find((p) => p.id === productId);
      if (!product) return;

      // Track selection so we can offer a shortcut to the existing item
      setSelectedCatalogProductId(product.id);

      // Map backend category string to ItemForm ProductCategory
      const resolvedCategory =
        (typeof (product as any).category === "string"
          ? ((product as any).category.toUpperCase() as any)
          : undefined) || values.category;

      // Try to resolve unit via reference data
      const unitMatch =
        (product as any).unit &&
        findUnitByCode((product as any).unit as string);
      const resolvedUnit =
        (product as any).unit ||
        unitMatch?.code ||
        unitMatch?.name ||
        values.unit ||
        defaultUnitCode;

      setValues({
        ...values,
        sku: values.sku || product.sku || "",
        name: values.name || product.name || "",
        description: values.description || product.description || "",
        sellingPrice:
          values.sellingPrice ||
          (product.unitPrice != null ? String(product.unitPrice) : ""),
        costPrice:
          values.costPrice ||
          (product.unitPrice != null ? String(product.unitPrice) : ""),
        unitPrice:
          values.unitPrice ||
          (product.unitPrice != null ? String(product.unitPrice) : ""),
        unit: resolvedUnit as any,
        category: resolvedCategory as any,
      });
    },
    [catalogProducts, defaultUnitCode, findUnitByCode, setValues, values]
  );

  const hydrateFromProduct = useCallback(
    (product: ProductLookupResponse) => {
      // Resolve unit and category from reference data when available
      const unitFromRef =
        product.unitOfMeasure &&
        findUnitByCode(
          product.unitOfMeasure.code || product.unitOfMeasure.name || ""
        );

      const resolvedUnit =
        product.unitOfMeasure?.code ||
        product.unitOfMeasure?.name ||
        unitFromRef?.code ||
        unitFromRef?.name ||
        defaultUnitCode;

      const resolvedCategory =
        product.category?.name
          ? mapCategoryToEnum(product.category.name)
          : undefined;

      setValues({
        ...values,
        sku: values.sku || product.sku || "",
        name: values.name || product.name || "",
        description: values.description || product.description || "",
        gtin: values.gtin || product.gtin || "",
        ndc: values.ndc || product.ndc || "",
        udi: values.udi || product.udi || "",
        serialNumber: values.serialNumber || product.serialNumber || "",
        batchNumber: values.batchNumber || product.batchNumber || "",
        sellingPrice: values.sellingPrice || product.unitPrice || "",
        costPrice: values.costPrice || product.unitPrice || "",
        stockQuantity:
          values.stockQuantity ||
          (product.stockQuantity != null ? product.stockQuantity.toString() : ""),
        minStockLevel:
          values.minStockLevel ||
          (product.minStockLevel != null ? product.minStockLevel.toString() : ""),
        maxStockLevel:
          values.maxStockLevel ||
          (product.maxStockLevel != null ? product.maxStockLevel.toString() : ""),
        expiryDate:
          values.expiryDate ||
          (product.expiryDate ? product.expiryDate.slice(0, 10) : ""),
        manufacturer: values.manufacturer || product.manufacturer?.name || "",
        brand: values.brand || product.brand?.name || "",
        unit: values.unit || resolvedUnit || values.unit,
        category: (values.category || resolvedCategory || values.category) as any,
        inventoryAccount: values.inventoryAccount,
      });
    },
    [setValues, values, defaultUnitCode, findUnitByCode, mapCategoryToEnum]
  );

  const performLookup = useCallback(
    async ({ gtin, ndc, udi }: { gtin?: string | null; ndc?: string | null; udi?: string | null }) => {
      const payload = {
        gtin: gtin?.trim() || undefined,
        ndc: ndc?.trim() || undefined,
        udi: udi?.trim() || undefined,
      };
      if (!payload.gtin && !payload.ndc && !payload.udi) {
        setLookupStatus("error");
        setLookupMessage("Provide GTIN, NDC, or UDI to search.");
        return;
      }

      setLookupStatus("searching");
      setLookupMessage("Looking up product...");

      try {
        const product = await itemService.lookupProduct(payload);
        setMatchedProduct(product);
        hydrateFromProduct(product);
        setLookupStatus("matched");
        setLookupMessage(`Matched ${product.name} (${product.sku})`);
      } catch (error) {
        setMatchedProduct(null);
        if (isAxiosError(error) && error.response?.status === 404) {
          setLookupStatus("not-found");
          setLookupMessage("No matching product found. Continue with manual entry.");
        } else {
          setLookupStatus("error");
          setLookupMessage(error instanceof Error ? error.message : "Failed to lookup product.");
        }
      }
    },
    [hydrateFromProduct]
  );

  const handleManualLookup = useCallback(() => {
    performLookup({ gtin: values.gtin, ndc: values.ndc, udi: values.udi });
  }, [performLookup, values.gtin, values.ndc, values.udi]);

  const getFieldError = (field: string) => {
    return errors.find((e) => e.field === field)?.message;
  };

  const handleBarcodeScan = (data: BarcodeData) => {
    // Auto-populate fields from barcode data
    if (data.gtin) {
      setValue("gtin", data.gtin);
    }
    if (data.ndc) {
      setValue("ndc", data.ndc);
    }
    if (data.udi) {
      setValue("udi", data.udi);
    }
    if (data.serialNumber) {
      setValue("serialNumber", data.serialNumber);
    }
    if (data.lotNumber) {
      setValue("batchNumber", data.lotNumber);
    }
    if (data.expiryDate) {
      setValue("expiryDate", data.expiryDate);
    }
    
    // Close scanner after successful scan
    setShowBarcodeScanner(false);
    performLookup({ gtin: data.gtin, ndc: data.ndc, udi: data.udi });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-sm text-muted-foreground">Loading item...</div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Header with brand color accent */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-primary opacity-30 rounded-lg blur-xl"></div>
        <div className="relative flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary/20 pb-6 bg-card/50 backdrop-blur-sm rounded-lg p-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold text-foreground">{isNew ? "Create Item" : "Edit Item"}</h1>
            <p className="text-sm text-muted-foreground">
              {isNew ? "Add a new item to your inventory" : "Update item details"}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button form={formId} type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isNew ? "Save Item" : "Update Item"}
            </Button>
          </div>
        </div>
      </div>

      {/* Compact Section Navigator - Integrated */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border/50 py-2 mb-6">
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex w-full gap-2">
            {formSections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;

              let accent =
                "border border-transparent hover:border-primary/40 hover:bg-card/40";
              if (section.id === "section-lookup") {
                accent = isActive
                  ? "border border-[#0f4c5c] bg-[#0f4c5c]/20 text-foreground"
                  : "border border-transparent hover:border-[#0f4c5c]/40 hover:bg-[#0f4c5c]/10";
              } else if (section.id === "section-type" || section.id === "section-additional") {
                accent = isActive
                  ? "border border-[#9a031e] bg-[#9a031e]/20 text-foreground"
                  : "border border-transparent hover:border-[#9a031e]/40 hover:bg-[#9a031e]/10";
              } else if (section.id === "section-basics" || section.id === "section-identification") {
                accent = isActive
                  ? "border border-[#5f0f40] bg-[#5f0f40]/20 text-foreground"
                  : "border border-transparent hover:border-[#5f0f40]/40 hover:bg-[#5f0f40]/10";
              } else if (section.id === "section-physical" || section.id === "section-purchase") {
                accent = isActive
                  ? "border border-[#e36414] bg-[#e36414]/20 text-foreground"
                  : "border border-transparent hover:border-[#e36414]/40 hover:bg-[#e36414]/10";
              } else if (section.id === "section-sales") {
                accent = isActive
                  ? "border border-[#fb8b24] bg-[#fb8b24]/20 text-foreground"
                  : "border border-transparent hover:border-[#fb8b24]/40 hover:bg-[#fb8b24]/10";
              } else if (section.id === "section-inventory") {
                accent = isActive
                  ? "border border-[#0f4c5c] bg-[#0f4c5c]/20 text-foreground"
                  : "border border-transparent hover:border-[#0f4c5c]/40 hover:bg-[#0f4c5c]/10";
              }

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  className={cn(
                    "flex-1 min-w-[120px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                    "text-muted-foreground",
                    accent
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{section.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

        <form id={formId} onSubmit={handleSubmit} className="space-y-12">
          {/* Barcode / Quick Lookup + Catalog selection */}
          <ItemFormLookupSection
            isNew={isNew}
            values={values}
            setValue={setValue}
            isSubmitting={isSubmitting}
            showBarcodeScanner={showBarcodeScanner}
            onToggleScanner={() => setShowBarcodeScanner((prev) => !prev)}
            lookupStatus={lookupStatus}
            lookupMessage={lookupMessage}
            matchedProduct={matchedProduct}
            onManualLookup={handleManualLookup}
            onBarcodeScan={handleBarcodeScan}
            onLookupErrorMessage={(message) => setLookupMessage(message)}
            registerSectionRef={registerSectionRef}
            catalogProducts={catalogProducts}
            isCatalogLoading={catalogLoading}
            onCatalogProductSelect={handleCatalogProductSelect}
          />

          {/* If the user picked an existing catalog product while creating a new item,
              gently steer them toward editing that product's inventory instead of
              accidentally creating a duplicate with the same SKU. */}
          {isNew && selectedCatalogProduct && (
            <div className="mt-2 rounded-lg border border-border/60 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">
                    This product is already in your catalog.
                  </p>
                  <p className="mt-0.5">
                    You can update its inventory and other details directly instead of creating a duplicate.
                  </p>
                  <p className="mt-1 text-[11px]">
                    Selected: <span className="font-semibold">{selectedCatalogProduct.name}</span>{" "}
                    (<span className="font-mono">{selectedCatalogProduct.sku}</span>)
                  </p>
                </div>
                <div className="flex flex-col items-stretch gap-2 min-w-[180px]">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    className="w-full"
                    onClick={() => {
                      router.push(`/items/${selectedCatalogProduct.id}?tab=inventory`);
                    }}
                  >
                    Go to Inventory for this item
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      // Clear catalog selection hint but keep the prefilled values
                      setSelectedCatalogProductId(null);
                    }}
                  >
                    Keep as template (I’ll use a different SKU)
                  </Button>
                </div>
              </div>
            </div>
          )}

          <ItemFormTypeSection
            values={values}
            setValue={setValue}
            isSubmitting={isSubmitting}
            registerSectionRef={registerSectionRef}
          />

      {/* Basic Details */}
      <ItemFormBasicDetailsSection
        values={values}
        setValue={setValue}
        getFieldError={getFieldError}
        isSubmitting={isSubmitting}
        units={units}
        unitsLoading={unitsLoading}
        registerSectionRef={registerSectionRef}
      />

      {/* Physical Attributes */}
      {values.type === "GOODS" && (
        <ItemFormPhysicalSection
          values={values}
          setValue={setValue}
          isSubmitting={isSubmitting}
          registerSectionRef={registerSectionRef}
        />
      )}

      {/* Identification/Categorization */}
      <ItemFormIdentificationSection
        values={values}
        setValue={setValue}
        isSubmitting={isSubmitting}
        categories={categories}
        brands={brands}
        manufacturers={manufacturers}
        categoriesLoading={categoriesLoading}
        brandsLoading={brandsLoading}
        manufacturersLoading={manufacturersLoading}
        mapCategoryToEnum={mapCategoryToEnum}
        registerSectionRef={registerSectionRef}
      />

      {/* Sales Information */}
      <ItemFormSalesSection
        values={values}
        setValue={setValue}
        getFieldError={getFieldError}
        isSubmitting={isSubmitting}
        revenueAccounts={revenueAccounts}
        revenueAccountsLoading={revenueAccountsLoading}
        registerSectionRef={registerSectionRef}
      />

      {/* Purchase Information */}
      <ItemFormPurchaseSection
        values={values}
        setValue={setValue}
        getFieldError={getFieldError}
        isSubmitting={isSubmitting}
        expenseAccounts={expenseAccounts}
        expenseAccountsLoading={expenseAccountsLoading}
        registerSectionRef={registerSectionRef}
      />

      {/* Inventory Tracking */}
      <ItemFormInventorySection
        values={values}
        setValue={setValue}
        getFieldError={getFieldError}
        isSubmitting={isSubmitting}
        assetAccounts={assetAccounts}
        assetAccountsLoading={assetAccountsLoading}
        registerSectionRef={registerSectionRef}
      />

      {/* Additional Information */}
      <ItemFormAdditionalSection
        values={values}
        setValue={setValue}
        isSubmitting={isSubmitting}
        registerSectionRef={registerSectionRef}
      />

      {/* Error Summary */}
      {errors.length > 0 && (
        <div 
          id="error-summary"
          className="border border-error bg-error/10 rounded-lg p-4 space-y-2"
          ref={(el) => {
            // Auto-scroll to error summary when errors appear
            if (el && errors.length > 0) {
              setTimeout(() => {
                el.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }, 100);
            }
          }}
        >
          <div className="flex items-center gap-2 text-error font-semibold">
            <AlertTriangle className="h-5 w-5" />
            <span>Please fix the following {errors.length === 1 ? "error" : "errors"}:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-sm text-error/90 ml-7">
            {errors.map((error, index) => {
              // Get field label for better UX
              const fieldLabels: Record<string, string> = {
                sku: "SKU",
                name: "Name",
                category: "Category",
                unit: "Unit",
                unitPrice: "Unit Price",
                stockQuantity: "Stock Quantity",
                locationId: "Location",
                minStockLevel: "Min Stock Level",
                maxStockLevel: "Max Stock Level",
                sellingPrice: "Selling Price",
                costPrice: "Cost Price",
                general: "General",
              };
              const fieldLabel = fieldLabels[error.field] || error.field;
              return (
                <li key={index}>
                  <strong>{fieldLabel}:</strong> {error.message}
                </li>
              );
            })}
          </ul>
        </div>
      )}
        </form>

      <div className="sticky bottom-0 z-20 border-t-2 border-primary/20 bg-background/95 backdrop-blur py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            {hasErrors
              ? `Resolve ${errors.length} validation ${errors.length === 1 ? "issue" : "issues"} before submitting.`
              : "Review your information and save when ready."}
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => handleSubmit()} disabled={isSubmitting}>
              Save draft
            </Button>
            <Button form={formId} type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isNew ? "Save Item" : "Update Item"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

