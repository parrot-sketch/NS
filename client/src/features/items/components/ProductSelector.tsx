/**
 * ProductSelector Component
 * Enterprise-grade, reusable product selector with context-aware filtering
 * Uses React Query hooks for optimal performance and caching
 */

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus, Package, AlertCircle, Loader2, X } from "lucide-react";
import { useProducts, type ProductSelectionContext } from "../hooks/useProducts";
import { itemService } from "@/services/itemService";
import type { Item } from "../types/item";
import { cn } from "@/lib/utils";
import Button from "@/components/ui/Button";

export interface ProductSelectorProps {
  value?: string;
  onChange: (productId: string, product?: Item) => void;
  context?: ProductSelectionContext;
  locationId?: string;
  allowCreate?: boolean;
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  className?: string;
  onAddNew?: () => void;
  readOnly?: boolean; // Show read-only display when product is pre-filled
  preFilledProduct?: Item; // Pre-filled product data (for when product is already selected)
}

/**
 * ProductSelector Component
 * Context-aware product selection with search and filtering
 */
export default function ProductSelector({
  value,
  onChange,
  context = "direct_receive",
  locationId,
  allowCreate = false,
  disabled = false,
  error,
  placeholder,
  className,
  onAddNew,
  readOnly = false,
  preFilledProduct,
}: ProductSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [showTopFade, setShowTopFade] = useState(false);
  const [showBottomFade, setShowBottomFade] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Use React Query hook for product fetching (decoupled from UI)
  const {
    products,
    isLoading,
    error: fetchError,
    refetch,
  } = useProducts({
    context,
    locationId,
    search: searchTerm,
    limit: 100,
    enabled: isOpen || !!searchTerm, // Only fetch when dropdown is open or search is active
  });

  // Fetch selected product by ID if it's not in the products list and we have a value
  const { data: fetchedProduct } = useQuery({
    queryKey: ["items", value],
    queryFn: async () => {
      if (!value) return null;
      const response = await itemService.getItemById(value);
      return response.data;
    },
    enabled: !!value && !preFilledProduct && !products.find((p) => p.id === value),
    staleTime: 5 * 60 * 1000,
  });

  // Find selected product - prefer preFilledProduct, then fetchedProduct, then from products list
  const selectedProduct = preFilledProduct || fetchedProduct || products.find((p) => p.id === value);

  // Handle scroll indicators
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer || !isOpen) return;

    const updateScrollIndicators = () => {
      const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
      setShowTopFade(scrollTop > 10);
      setShowBottomFade(scrollTop < scrollHeight - clientHeight - 10);
    };

    updateScrollIndicators();
    scrollContainer.addEventListener('scroll', updateScrollIndicators);
    
    // Also check when products change
    const observer = new MutationObserver(updateScrollIndicators);
    observer.observe(scrollContainer, { childList: true, subtree: true });

    return () => {
      scrollContainer.removeEventListener('scroll', updateScrollIndicators);
      observer.disconnect();
    };
  }, [isOpen, products]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    // Prevent body scroll when dropdown is open (optional - can be removed if not desired)
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      // Ensure dropdown is visible above all elements
      if (dropdownRef.current) {
        dropdownRef.current.style.zIndex = '9999';
      }
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  const handleSelect = useCallback(
    (product: Item) => {
      onChange(product.id, product);
      setIsOpen(false);
      setSearchTerm("");
    },
    [onChange]
  );

  const handleAddNew = useCallback(() => {
    if (onAddNew) {
      onAddNew();
    } else {
      // Default: navigate to new item page
      window.location.href = "/items/new";
    }
    setIsOpen(false);
  }, [onAddNew]);

  // If read-only and product is selected, show read-only display
  if (readOnly && selectedProduct) {
    return (
      <div className={cn("relative", className)}>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
          <Package className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-foreground truncate">
              {selectedProduct.name}
            </div>
            <div className="text-xs text-muted-foreground">
              SKU: {selectedProduct.sku}
            </div>
          </div>
          <div className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            Pre-filled
          </div>
        </div>
        {error && (
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-error">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div 
      className={cn("relative", className)} 
      style={{ isolation: 'isolate' }}
      data-product-selector-container
    >
      {/* Selected Product Display / Search Input */}
          <div className="relative" style={{ zIndex: 1 }}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={isOpen ? searchTerm : selectedProduct?.name || ""}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (!isOpen) setIsOpen(true);
                }}
                onFocus={() => setIsOpen(true)}
                placeholder={
                  placeholder ||
                  (context === "purchase_order"
                    ? "Search products with stock..."
                    : "Search products...")
                }
                disabled={disabled}
                className={cn(
                  "w-full rounded-lg border border-border bg-background pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors",
                  error && "border-error focus:ring-error/40",
                  disabled && "cursor-not-allowed opacity-50",
                  selectedProduct && !isOpen && "bg-muted/30"
                )}
              />
              {isLoading && (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground pointer-events-none" />
              )}
              {!isLoading && searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {!isLoading && !searchTerm && selectedProduct && !isOpen && (
                <button
                  type="button"
                  onClick={() => setIsOpen(true)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  title="Change product"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

        {/* Dropdown */}
        {isOpen && (
          <div
            ref={dropdownRef}
            className="absolute z-[9999] mt-1 w-full rounded-lg border border-border bg-card shadow-2xl max-h-96 overflow-hidden"
            style={{ 
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              maxHeight: '24rem', // 96 * 0.25rem = 24rem
              isolation: 'isolate', // Create new stacking context
              willChange: 'transform', // Optimize for animations
              zIndex: 9999, // Explicit z-index
              // Ensure dropdown is above everything
              transform: 'translateZ(0)', // Force hardware acceleration
            }}
          >
            {/* Top fade indicator */}
            {showTopFade && (
              <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-card to-transparent pointer-events-none z-10" />
            )}
            
            {/* Bottom fade indicator */}
            {showBottomFade && (
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-card to-transparent pointer-events-none z-10" />
            )}
            
            <div 
              ref={scrollContainerRef}
              className="overflow-y-auto overscroll-contain product-selector-dropdown relative"
              style={{ 
                maxHeight: '24rem',
                minHeight: '8rem', // Ensure minimum height for better UX
                WebkitOverflowScrolling: 'touch', // Smooth scrolling on iOS
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(0, 0, 0, 0.2) transparent',
                // Better scrolling behavior
                overscrollBehavior: 'contain',
                // Ensure smooth scrolling
                scrollBehavior: 'smooth',
              }}
            >
              {/* Add New Option */}
              {allowCreate && (
                <button
                  type="button"
                  onClick={handleAddNew}
                  className="flex w-full items-center gap-2 border-b border-border px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Plus className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-foreground">Add New Product</div>
                    <div className="text-xs text-muted-foreground">
                      Create a new product in the catalog
                    </div>
                  </div>
                </button>
              )}

              {/* Products List */}
              {isLoading ? (
                <div className="flex items-center justify-center px-4 py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">Loading products...</span>
                </div>
              ) : fetchError ? (
                <div className="flex items-center gap-2 px-4 py-8 text-sm text-error">
                  <AlertCircle className="h-4 w-4" />
                  <span>Failed to load products. Please try again.</span>
                </div>
              ) : products.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {searchTerm ? (
                    <>
                      <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
                      <p>No products found matching "{searchTerm}"</p>
                      {allowCreate && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={handleAddNew}
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Create New Product
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      <Package className="mx-auto h-8 w-8 mb-2 opacity-50" />
                      <p>No products available</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {products.map((product, productIndex) => {
                    const hasStock =
                      product.inventoryStatus?.totalQuantity > 0 ||
                      product.stockQuantity > 0;
                    const isSelected = product.id === value;

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleSelect(product)}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/50 active:bg-muted/70 transition-colors focus:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:ring-inset",
                          isSelected && "bg-primary/5 border-l-2 border-l-primary"
                        )}
                        style={{ scrollMargin: '0.5rem' }} // Better scroll positioning
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                          <Package className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-foreground truncate">
                                {product.name}
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                <span className="font-mono">SKU: {product.sku}</span>
                                {product.categoryRelation?.name && (
                                  <>
                                    <span>•</span>
                                    <span>{product.categoryRelation.name}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <div className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                Selected
                              </div>
                            )}
                          </div>
                          {/* Stock Status Indicator - Show for all contexts */}
                          <div className="mt-1.5 flex items-center gap-2">
                            {hasStock ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                                In Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                No Stock
                              </span>
                            )}
                            {product.inventoryStatus?.totalQuantity !== undefined && (
                              <span className="text-xs text-muted-foreground">
                                Qty: {product.inventoryStatus.totalQuantity}
                              </span>
                            )}
                            {context === "direct_receive" && !hasStock && (
                              <span className="text-xs text-muted-foreground italic">
                                (Can receive stock)
                              </span>
                            )}
                          </div>
                          {/* Price */}
                          {product.unitPrice > 0 && (
                            <div className="mt-1 text-xs font-medium text-foreground">
                              ${Number(product.unitPrice).toFixed(2)}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-error">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Context Hint */}
      {!error && !isOpen && (
        <div className="mt-1.5 text-xs text-muted-foreground">
          {context === "purchase_order" && "Select products you currently stock"}
          {context === "direct_receive" && "Showing products with stock. Search to find products without stock."}
          {context === "inventory_adjust" && "Select products with stock in this location"}
          {context === "sales_order" && "Select products with available stock"}
        </div>
      )}
    </div>
  );
}

