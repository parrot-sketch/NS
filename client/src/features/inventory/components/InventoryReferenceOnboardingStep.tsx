"use client";

/**
 * InventoryReferenceOnboardingStep
 * Inline onboarding for reference data (categories & units) on the dashboard.
 * Uses the shared referenceDataService and React Query, but stays inside the dashboard.
 */

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layers, Ruler, CheckCircle2, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import {
  referenceDataService,
  type Category,
  type UnitOfMeasure,
  type CreateCategoryData,
  type CreateUnitData,
} from "@/services/referenceDataService";

interface InventoryReferenceOnboardingStepProps {
  onCompleted?: () => void;
}

const MEDICAL_CATEGORIES: Array<Pick<CreateCategoryData, "name" | "code" | "description">> = [
  { name: "Medication", code: "MED", description: "Pharmaceutical drugs and medicines" },
  { name: "Medical Device", code: "DEV", description: "Medical equipment and devices" },
  { name: "Consumable", code: "CON", description: "Disposable medical supplies" },
  { name: "Equipment", code: "EQP", description: "Medical equipment and instruments" },
  { name: "Supply", code: "SUP", description: "General medical supplies" },
  { name: "Diagnostic", code: "DIA", description: "Diagnostic tools and test kits" },
  { name: "Surgical", code: "SUR", description: "Surgical instruments and supplies" },
  {
    name: "Personal Protective Equipment",
    code: "PPE",
    description: "PPE items (masks, gloves, gowns, respirators)",
  },
  { name: "Laboratory", code: "LAB", description: "Laboratory supplies and reagents" },
  { name: "Emergency", code: "EMG", description: "Emergency and crash-cart supplies" },
];

const DEFAULT_UNITS: Array<CreateUnitData> = [
  // Count-based units commonly used in medical inventory
  { name: "Piece", code: "PCS", symbol: "pcs", type: "COUNT" },
  { name: "Box", code: "BOX", symbol: "bx", type: "COUNT" },
  { name: "Pack", code: "PK", symbol: "pk", type: "COUNT" },
  { name: "Bottle", code: "BTL", symbol: "btl", type: "COUNT" },
  { name: "Vial", code: "VIAL", symbol: "vial", type: "COUNT" },
  { name: "Ampoule", code: "AMP", symbol: "amp", type: "COUNT" },
  { name: "Tablet", code: "TAB", symbol: "tab", type: "COUNT" },
  { name: "Capsule", code: "CAP", symbol: "cap", type: "COUNT" },
  { name: "Strip", code: "STRP", symbol: "strip", type: "COUNT" },
  { name: "Syringe", code: "SYR", symbol: "syr", type: "COUNT" },
  // Volume units for liquids
  { name: "Milliliter", code: "ML", symbol: "mL", type: "VOLUME" },
  { name: "Liter", code: "L", symbol: "L", type: "VOLUME" },
  // Weight units for solids
  { name: "Milligram", code: "MG", symbol: "mg", type: "WEIGHT" },
  { name: "Gram", code: "G", symbol: "g", type: "WEIGHT" },
];

export default function InventoryReferenceOnboardingStep({
  onCompleted,
}: InventoryReferenceOnboardingStepProps) {
  const queryClient = useQueryClient();

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => referenceDataService.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: units = [], isLoading: unitsLoading } = useQuery<UnitOfMeasure[]>({
    queryKey: ["units"],
    queryFn: () => referenceDataService.getUnits(),
    staleTime: 5 * 60 * 1000,
  });

  const createCategory = useMutation({
    mutationFn: (data: CreateCategoryData) => referenceDataService.createCategory(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });

  const createUnit = useMutation({
    mutationFn: (data: CreateUnitData) => referenceDataService.createUnit(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["units"] }),
  });

  const saving = createCategory.isPending || createUnit.isPending;
  const loading = categoriesLoading || unitsLoading;

  const categoryCount = categories.length;
  const unitCount = units.length;

  const hasMinimumData = categoryCount >= 3 && unitCount >= 3;

  const missingDefaultCategories = useMemo(
    () => MEDICAL_CATEGORIES.filter((c) => !categories.some((existing) => existing.name === c.name)),
    [categories]
  );

  const missingDefaultUnits = useMemo(
    () => DEFAULT_UNITS.filter((u) => !units.some((existing) => existing.code === u.code)),
    [units]
  );

  const handleSeedCategories = async () => {
    if (missingDefaultCategories.length === 0) return;
    await Promise.allSettled(
      missingDefaultCategories.map((cat) =>
        createCategory.mutateAsync({
          name: cat.name,
          code: cat.code,
          description: cat.description,
        })
      )
    );
  };

  const handleSeedUnits = async () => {
    if (missingDefaultUnits.length === 0) return;
    await Promise.allSettled(missingDefaultUnits.map((unit) => createUnit.mutateAsync(unit)));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card/70 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Layers className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Reference data foundation</h3>
            <p className="text-xs text-muted-foreground">
              Create a few core categories and units of measure so products and stock can be organized consistently.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Layers className="h-3.5 w-3.5 text-primary" />
              Categories
            </span>
            {categoryCount >= 3 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                <CheckCircle2 className="h-3 w-3" />
                Ready
              </span>
            )}
          </div>
          <p className="text-muted-foreground">At least 3 medical categories recommended.</p>
          <p className="mt-2 text-foreground">
            <span className="text-sm font-semibold">{categoryCount}</span>{" "}
            <span className="text-xs text-muted-foreground">categories configured</span>
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full justify-center text-[11px]"
            disabled={saving || missingDefaultCategories.length === 0}
            onClick={handleSeedCategories}
          >
            <Plus className="mr-1 h-3 w-3" />
            Add recommended medical categories
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-4 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Ruler className="h-3.5 w-3.5 text-primary" />
              Units of measure
            </span>
            {unitCount >= 3 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                <CheckCircle2 className="h-3 w-3" />
                Ready
              </span>
            )}
          </div>
          <p className="text-muted-foreground">At least 3 units recommended (e.g. piece, box, pack).</p>
          <p className="mt-2 text-foreground">
            <span className="text-sm font-semibold">{unitCount}</span>{" "}
            <span className="text-xs text-muted-foreground">units configured</span>
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full justify-center text-[11px]"
            disabled={saving || missingDefaultUnits.length === 0}
            onClick={handleSeedUnits}
          >
            <Plus className="mr-1 h-3 w-3" />
            Add basic units
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
        <span>
          Status:{" "}
          {loading
            ? "Checking reference data…"
            : hasMinimumData
            ? "Reference data looks good."
            : "Add a few more categories and units to complete this step."}
        </span>
        <Button
          variant="primary"
          size="sm"
          disabled={!hasMinimumData || saving}
          className="text-[11px]"
          onClick={() => {
            if (!hasMinimumData) return;
            onCompleted?.();
          }}
        >
          Mark step complete
        </Button>
      </div>
    </div>
  );
}


