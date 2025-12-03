/**
 * Step 3: Initial Stock Levels
 * Set current inventory quantities
 */

"use client";

import Button from "@/components/ui/Button";
import { useItems } from "@/features/items/hooks/useItems";

interface Step3InitialStockProps {
  onComplete: (data: any) => void;
  onSkip: () => void;
  products?: any;
}

export default function Step3InitialStock({ onComplete, onSkip, products }: Step3InitialStockProps) {
  // Use React Query hook for items
  const { items, isLoading: loading } = useItems({
    initialParams: { limit: 100 },
    autoFetch: true,
  });

  const handleSkip = () => {
    onComplete({ stockLevels: {} });
    onSkip();
  };

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading products...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-info/5 border-l-2 border-info rounded p-3">
          <p className="text-sm text-foreground">
            No products found. Add products first, then come back to set stock levels.
          </p>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={handleSkip}>
            Skip for Now
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-info/5 border-l-2 border-info rounded p-3">
        <p className="text-sm text-foreground">
          Set initial stock quantities for your products. You can adjust these later through inventory adjustments.
        </p>
      </div>

      <div className="py-12 text-center space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Initial Stock Setup</h3>
          <p className="text-muted-foreground">
            Found {items.length} product{items.length !== 1 ? "s" : ""}. You can set stock levels individually from the Items page.
          </p>
        </div>
        <Button variant="outline" onClick={handleSkip}>
          Skip for Now
        </Button>
      </div>
    </div>
  );
}

