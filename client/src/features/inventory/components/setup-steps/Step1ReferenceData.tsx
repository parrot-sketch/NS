/**
 * Step 1: Reference Data Setup
 * Set up categories, units of measure, brands, and manufacturers
 */

"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Plus, X, CheckCircle2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import FormSection from "@/components/forms/FormSection";
import FormField from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import { referenceDataService, type Category, type Brand, type Manufacturer, type UnitOfMeasure, type CreateBrandData, type CreateManufacturerData, type CreateCategoryData, type CreateUnitData } from "@/services/referenceDataService";
import { cn } from "@/lib/utils";

interface Step1ReferenceDataProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
}

// Medical Inventory Categories - Predefined for medical inventory systems
const MEDICAL_CATEGORIES = [
  { name: "Medication", code: "MED", description: "Pharmaceutical drugs and medicines" },
  { name: "Medical Device", code: "DEV", description: "Medical equipment and devices" },
  { name: "Consumable", code: "CON", description: "Disposable medical supplies" },
  { name: "Equipment", code: "EQP", description: "Medical equipment and instruments" },
  { name: "Supply", code: "SUP", description: "General medical supplies" },
  { name: "Diagnostic", code: "DIA", description: "Diagnostic tools and test kits" },
  { name: "Surgical", code: "SUR", description: "Surgical instruments and supplies" },
  { name: "Personal Protective Equipment", code: "PPE", description: "PPE items (masks, gloves, gowns)" },
  { name: "Laboratory", code: "LAB", description: "Laboratory supplies and reagents" },
  { name: "Emergency", code: "EMG", description: "Emergency medical supplies" },
];

const DEFAULT_UNITS = [
  // Count-based units
  { name: "Piece", code: "PCS", symbol: "pcs", type: "COUNT" as const },
  { name: "Box", code: "BOX", symbol: "bx", type: "COUNT" as const },
  { name: "Pack", code: "PK", symbol: "pk", type: "COUNT" as const },
  { name: "Bottle", code: "BTL", symbol: "btl", type: "COUNT" as const },
  { name: "Vial", code: "VIAL", symbol: "vial", type: "COUNT" as const },
  { name: "Ampoule", code: "AMP", symbol: "amp", type: "COUNT" as const },
  { name: "Tablet", code: "TAB", symbol: "tab", type: "COUNT" as const },
  { name: "Capsule", code: "CAP", symbol: "cap", type: "COUNT" as const },
  { name: "Strip", code: "STRP", symbol: "strip", type: "COUNT" as const },
  { name: "Syringe", code: "SYR", symbol: "syr", type: "COUNT" as const },
  // Volume units
  { name: "Milliliter", code: "ML", symbol: "mL", type: "VOLUME" as const },
  { name: "Liter", code: "L", symbol: "L", type: "VOLUME" as const },
  // Weight units
  { name: "Milligram", code: "MG", symbol: "mg", type: "WEIGHT" as const },
  { name: "Gram", code: "G", symbol: "g", type: "WEIGHT" as const },
];

export default function Step1ReferenceData({ onComplete, onSkip }: Step1ReferenceDataProps) {
  const queryClient = useQueryClient();
  
  // React Query hooks for data fetching
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: units = [], isLoading: unitsLoading } = useQuery({
    queryKey: ['units'],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: brands = [], isLoading: brandsLoading } = useQuery({
    queryKey: ['brands'],
    queryFn: () => referenceDataService.getBrands(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: manufacturers = [], isLoading: manufacturersLoading } = useQuery({
    queryKey: ['manufacturers'],
    queryFn: () => referenceDataService.getManufacturers(),
    staleTime: 5 * 60 * 1000,
  });

  const loading = categoriesLoading || unitsLoading || brandsLoading || manufacturersLoading;
  
  const [selectedCategoryNames, setSelectedCategoryNames] = useState<Set<string>>(new Set());
  const [selectedUnitCodes, setSelectedUnitCodes] = useState<Set<string>>(new Set());

  // Form states
  const [newCategory, setNewCategory] = useState({ name: "", code: "" });
  const [newUnit, setNewUnit] = useState({ name: "", code: "", symbol: "", type: "COUNT" as const });
  const [newBrand, setNewBrand] = useState({ name: "", code: "" });
  const [newManufacturer, setNewManufacturer] = useState({ name: "", code: "" });

  // Compute existing category names (memoized)
  const existingCategoryNames = useMemo(
    () => new Set(categories.map((c) => c.name)),
    [categories]
  );

  // Compute existing unit codes (memoized)
  const existingUnitCodes = useMemo(
    () => new Set(units.map((u) => u.code)),
    [units]
  );

  // Track previous values to avoid unnecessary updates
  const prevCategoryNamesRef = useRef<string>('');

  // Sync selectedCategoryNames with existing categories (one-way sync)
  useEffect(() => {
    const existingNamesString = Array.from(existingCategoryNames).sort().join(',');
    
    // Only update if the categories actually changed (not just reference)
    if (existingNamesString !== prevCategoryNamesRef.current) {
      prevCategoryNamesRef.current = existingNamesString;
      setSelectedCategoryNames(existingCategoryNames);
    }
  }, [existingCategoryNames]);

  // Track previous unit codes
  const prevUnitCodesRef = useRef<string>('');

  // Sync selectedUnitCodes with existing units (one-way sync)
  useEffect(() => {
    const existingCodesString = Array.from(existingUnitCodes).sort().join(',');
    
    // Only update if the units actually changed (not just reference)
    if (existingCodesString !== prevUnitCodesRef.current) {
      prevUnitCodesRef.current = existingCodesString;
      setSelectedUnitCodes(existingUnitCodes);
    }
  }, [existingUnitCodes]);

  // Mutations for creating data
  const createCategoryMutation = useMutation({
    mutationFn: (data: CreateCategoryData) => referenceDataService.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const createUnitMutation = useMutation({
    mutationFn: (data: CreateUnitData) => referenceDataService.createUnit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units'] });
    },
  });

  const createBrandMutation = useMutation({
    mutationFn: (data: CreateBrandData) => referenceDataService.createBrand(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
    },
  });

  const createManufacturerMutation = useMutation({
    mutationFn: (data: CreateManufacturerData) => referenceDataService.createManufacturer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['manufacturers'] });
    },
  });

  const saving = createCategoryMutation.isPending || 
                 createUnitMutation.isPending || 
                 createBrandMutation.isPending || 
                 createManufacturerMutation.isPending;

  const handleCreateDefaultCategories = async () => {
    try {
      for (const cat of MEDICAL_CATEGORIES) {
        if (!categories.find((c) => c.name === cat.name)) {
          await createCategoryMutation.mutateAsync({
            name: cat.name,
            code: cat.code,
            description: cat.description,
          });
        }
      }
    } catch (error) {
      console.error("Failed to create default categories:", error);
    }
  };

  const handleToggleCategory = (categoryName: string) => {
    setSelectedCategoryNames((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryName)) {
        newSet.delete(categoryName);
      } else {
        newSet.add(categoryName);
      }
      return newSet;
    });
  };

  const handleSaveCategories = async () => {
    try {
      const categoriesToCreate = MEDICAL_CATEGORIES.filter(
        (cat) => selectedCategoryNames.has(cat.name) && !categories.find((c) => c.name === cat.name)
      );
      
      if (categoriesToCreate.length > 0) {
        // Create all selected categories in parallel
        await Promise.allSettled(
          categoriesToCreate.map((cat) =>
            createCategoryMutation.mutateAsync({
              name: cat.name,
              code: cat.code,
              description: cat.description,
            })
          )
        );
      }
    } catch (error) {
      console.error("Failed to create categories:", error);
    }
  };

  const handleToggleUnit = (unitCode: string) => {
    setSelectedUnitCodes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(unitCode)) {
        newSet.delete(unitCode);
      } else {
        newSet.add(unitCode);
      }
      return newSet;
    });
  };

  const handleSaveUnits = async () => {
    try {
      const unitsToCreate = DEFAULT_UNITS.filter(
        (unit) => selectedUnitCodes.has(unit.code) && !units.find((u) => u.code === unit.code)
      );
      
      if (unitsToCreate.length > 0) {
        // Create all selected units in parallel
        await Promise.allSettled(
          unitsToCreate.map((unit) =>
            createUnitMutation.mutateAsync(unit)
          )
        );
      }
    } catch (error) {
      console.error("Failed to create units:", error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.name) return;
    try {
      await createCategoryMutation.mutateAsync({
        name: newCategory.name,
        code: newCategory.code || undefined,
      });
      setNewCategory({ name: "", code: "" });
    } catch (error) {
      console.error("Failed to create category:", error);
    }
  };

  const handleAddUnit = async () => {
    if (!newUnit.name || !newUnit.code) return;
    try {
      await createUnitMutation.mutateAsync(newUnit);
      setNewUnit({ name: "", code: "", symbol: "", type: "COUNT" as const });
    } catch (error) {
      console.error("Failed to create unit:", error);
    }
  };

  const handleAddBrand = async () => {
    if (!newBrand.name) return;
    try {
      // Generate code from name if not provided, ensuring it matches validation pattern
      const code = newBrand.code?.trim() || 
                   newBrand.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 20);
      
      await createBrandMutation.mutateAsync({
        name: newBrand.name,
        code: /^[A-Z0-9_-]+$/.test(code) ? code : undefined,
      });
      setNewBrand({ name: "", code: "" });
    } catch (error) {
      console.error("Failed to create brand:", error);
    }
  };

  const handleAddManufacturer = async () => {
    if (!newManufacturer.name) return;
    try {
      // Generate code from name if not provided, ensuring it matches validation pattern
      const code = newManufacturer.code?.trim() || 
                   newManufacturer.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 20);
      
      await createManufacturerMutation.mutateAsync({
        name: newManufacturer.name,
        code: /^[A-Z0-9_-]+$/.test(code) ? code : undefined,
      });
      setNewManufacturer({ name: "", code: "" });
    } catch (error) {
      console.error("Failed to create manufacturer:", error);
    }
  };

  const handleContinue = () => {
    onComplete({
      categories,
      units,
      brands,
      manufacturers,
    });
  };

  const hasMinimumData = categories.length >= 3 && units.length >= 3;

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3 mb-6">
        <p className="text-sm text-foreground">
          <strong>Required:</strong> Create at least 3 categories and 3 units of measure. Brands and manufacturers are optional but recommended.
        </p>
      </div>

      {/* Categories */}
      <FormSection title="Categories" required>
        <div className="space-y-4">
          <div className="bg-info/5 border-l-2 border-info rounded p-3">
            <p className="text-sm text-foreground">
              <strong>Select medical categories</strong> that apply to your inventory. You need at least 3 categories.
            </p>
          </div>
          
          <div className="space-y-2 max-h-64 overflow-y-auto border border-border rounded-lg p-3">
            {MEDICAL_CATEGORIES.map((cat) => {
              const isSelected = selectedCategoryNames.has(cat.name);
              const exists = categories.some((c) => c.name === cat.name);
              return (
                <label
                  key={cat.code}
                  className={cn(
                    "flex items-start gap-3 p-2 rounded cursor-pointer transition-colors",
                    "hover:bg-muted/30",
                    isSelected && "bg-primary/5"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleCategory(cat.name)}
                    disabled={saving || exists}
                    className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{cat.name}</span>
                      {exists && (
                        <span className="text-xs text-muted-foreground">(already exists)</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{cat.description}</p>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="text-sm text-muted-foreground">
              {selectedCategoryNames.size} of {MEDICAL_CATEGORIES.length} selected
              {selectedCategoryNames.size < 3 && (
                <span className="text-warning ml-2">
                  (need at least 3)
                </span>
              )}
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveCategories}
              disabled={selectedCategoryNames.size < 3 || saving}
            >
              {saving ? "Creating..." : "Create Selected"}
            </Button>
          </div>

          {categories.length > 0 && (
            <div className="pt-2 border-t border-border">
              <p className="text-sm font-medium mb-2">Created Categories ({categories.length})</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary rounded text-sm"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {cat.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Option to add custom category */}
          <div className="border-t border-border pt-4">
            <p className="text-sm font-medium mb-2">Need a custom category?</p>
            <div className="flex gap-2">
              <FormField label="Custom Category Name" className="flex-1">
                <input
                  type="text"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  placeholder="Enter custom category name"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <FormField label="Code" className="w-32">
                <input
                  type="text"
                  value={newCategory.code}
                  onChange={(e) => setNewCategory({ ...newCategory, code: e.target.value.toUpperCase() })}
                  placeholder="Code"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddCategory}
                  disabled={!newCategory.name || saving}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Custom
                </Button>
              </div>
            </div>
          </div>
        </div>
      </FormSection>

      {/* Units of Measure */}
      <FormSection title="Units of Measure" required>
        <div className="space-y-4">
          <div className="bg-info/5 border-l-2 border-info rounded p-3">
            <p className="text-sm text-foreground">
              <strong>Select units of measure</strong> that apply to your inventory. You need at least 3 units.
            </p>
          </div>
          
          <div className="space-y-2 max-h-48 overflow-y-auto border border-border rounded-lg p-3">
            {DEFAULT_UNITS.map((unit) => {
              const isSelected = selectedUnitCodes.has(unit.code);
              const exists = units.some((u) => u.code === unit.code);
              return (
                <label
                  key={unit.code}
                  className={cn(
                    "flex items-start gap-3 p-2 rounded cursor-pointer transition-colors",
                    "hover:bg-muted/30",
                    isSelected && "bg-accent/5"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleUnit(unit.code)}
                    disabled={saving || exists}
                    className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{unit.name}</span>
                      <span className="text-xs text-muted-foreground">({unit.code})</span>
                      {exists && (
                        <span className="text-xs text-muted-foreground">(already exists)</span>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="text-sm text-muted-foreground">
              {selectedUnitCodes.size} of {DEFAULT_UNITS.length} selected
              {selectedUnitCodes.size < 3 && (
                <span className="text-warning ml-2">
                  (need at least 3)
                </span>
              )}
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveUnits}
              disabled={selectedUnitCodes.size < 3 || saving}
            >
              {saving ? "Creating..." : "Create Selected"}
            </Button>
          </div>

          {units.length > 0 && (
            <div className="pt-2 border-t border-border">
              <p className="text-sm font-medium mb-2">Created Units ({units.length})</p>
              <div className="flex flex-wrap gap-2">
                {units.map((unit) => (
                  <div
                    key={unit.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-accent/10 text-accent-foreground rounded text-sm"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {unit.name} ({unit.code})
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Option to add custom unit */}
          <div className="border-t border-border pt-4">
            <p className="text-sm font-medium mb-2">Need a custom unit?</p>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Unit Name">
                <input
                  type="text"
                  value={newUnit.name}
                  onChange={(e) => setNewUnit({ ...newUnit, name: e.target.value })}
                  placeholder="Unit name"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <FormField label="Code">
                <input
                  type="text"
                  value={newUnit.code}
                  onChange={(e) => setNewUnit({ ...newUnit, code: e.target.value.toUpperCase() })}
                  placeholder="PCS"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <div className="flex items-end col-span-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddUnit}
                  disabled={!newUnit.name || !newUnit.code || saving}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Custom Unit
                </Button>
              </div>
            </div>
          </div>
        </div>
      </FormSection>

      {/* Brands */}
      <FormSection
        title="Brands"
        description="Brand names used on items, purchase orders, and analytics. Add at least your common clinical or supplier brands."
        collapsible
        defaultCollapsed={brands.length > 0}
      >
        <div className="space-y-4">
          {brands.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {brands.map((brand) => (
                <div
                  key={brand.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-success/10 text-success rounded-lg text-sm font-medium"
                >
                  {brand.name}
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <FormField label="Brand Name" className="flex-1">
              <input
                type="text"
                value={newBrand.name}
                onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })}
                placeholder="Brand name"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </FormField>
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddBrand}
                disabled={!newBrand.name || saving}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </FormSection>

      {/* Manufacturers */}
      <FormSection
        title="Manufacturers"
        description="Manufacturers for regulatory and supply chain tracking. These appear on items and across purchase/receive workflows."
        collapsible
        defaultCollapsed={manufacturers.length > 0}
      >
        <div className="space-y-4">
          {manufacturers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {manufacturers.map((mfr) => (
                <div
                  key={mfr.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-warning/10 text-warning rounded-lg text-sm font-medium"
                >
                  {mfr.name}
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <FormField label="Manufacturer Name" className="flex-1">
              <input
                type="text"
                value={newManufacturer.name}
                onChange={(e) => setNewManufacturer({ ...newManufacturer, name: e.target.value })}
                placeholder="Manufacturer name"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </FormField>
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddManufacturer}
                disabled={!newManufacturer.name || saving}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </FormSection>

      {/* Continue Button */}
      <div className="flex justify-end pt-4 border-t border-border">
        <Button
          variant="primary"
          onClick={handleContinue}
          disabled={!hasMinimumData || saving}
        >
          Continue to Products
        </Button>
      </div>
    </div>
  );
}

