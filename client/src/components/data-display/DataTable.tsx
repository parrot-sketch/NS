/**
 * DataTable Component
 * Reusable table component for displaying data
 * Separation of concerns: Pure UI component, receives data via props
 */

"use client";

import { useState, isValidElement, cloneElement } from "react";
import { ChevronDown, ChevronUp, MoreVertical, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Button from "@/components/ui/Button";
import type { ComponentType, ReactElement, ReactNode } from "react";

export interface ColumnDef<T> {
  id?: string;
  header: string | ReactNode;
  accessorKey?: keyof T;
  cell?: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  error?: Error | null;
  onRowClick?: (row: T) => void;
  selection?: {
    selected: string[];
    onSelect: (ids: string[]) => void;
    getRowId: (row: T) => string;
  };
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
  };
  sorting?: {
    column: string;
    direction: "asc" | "desc";
    onSort: (column: string, direction: "asc" | "desc") => void;
  };
  rowActions?: (row: T) => Array<{
    label: string;
    onClick: () => void;
    icon?: ReactNode | ComponentType<{ className?: string }>;
    variant?: "default" | "destructive" | "ghost" | "outline";
  }>;
  emptyMessage?: string;
  className?: string;
  rowClassName?: (row: T) => string | undefined;
}

/**
 * DataTable component
 * Displays data in a table format with sorting, pagination, and selection
 */
export default function DataTable<T extends Record<string, any>>({
  columns,
  data,
  isLoading = false,
  error,
  onRowClick,
  selection,
  pagination,
  sorting,
  rowActions,
  emptyMessage = "No data available",
  className,
  rowClassName,
}: DataTableProps<T>) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const renderRowActionIcon = (
    icon?: ReactNode | ComponentType<{ className?: string }>
  ) => {
    if (!icon) return null;

    if (isValidElement(icon)) {
      const element = icon as ReactElement<{ className?: string }>;
      return cloneElement(element, {
        className: cn("h-4 w-4", element.props.className),
      });
    }

    if (
      typeof icon === "function" ||
      (typeof icon === "object" &&
        icon !== null &&
        "render" in icon &&
        typeof (icon as any).render === "function")
    ) {
      const IconComponent = icon as ComponentType<{ className?: string }>;
      return <IconComponent className="h-4 w-4" />;
    }

    return icon;
  };

  const handleSort = (columnId: string) => {
    if (!sorting) return;

    const newDirection =
      sorting.column === columnId && sorting.direction === "asc"
        ? "desc"
        : "asc";
    sorting.onSort(columnId, newDirection);
  };

  const handleSelectAll = () => {
    if (!selection) return;
    if (selection.selected.length === data.length) {
      selection.onSelect([]);
    } else {
      const allIds = data.map((row) => selection.getRowId(row));
      selection.onSelect(allIds);
    }
  };

  const handleSelectRow = (row: T) => {
    if (!selection) return;
    const rowId = selection.getRowId(row);
    const isSelected = selection.selected.includes(rowId);

    if (isSelected) {
      selection.onSelect(selection.selected.filter((id) => id !== rowId));
    } else {
      selection.onSelect([...selection.selected, rowId]);
    }
  };

  const isRowSelected = (row: T): boolean => {
    if (!selection) return false;
    return selection.selected.includes(selection.getRowId(row));
  };

  if (error) {
    return (
      <div className={cn("w-full", className)}>
        <div className="flex items-center justify-center py-12 text-error">
          {error.message || "Something went wrong"}
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn("w-full", className)}>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={cn("w-full", className)}>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">{emptyMessage}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {selection && (
              <th className="w-12 px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={
                    data.length > 0 && selection.selected.length === data.length
                  }
                  onChange={handleSelectAll}
                  className="rounded border-border"
                />
              </th>
            )}
            {columns.map((column, columnIndex) => {
              const columnId =
                column.id ?? String(column.accessorKey ?? columnIndex);
              return (
              <th
                key={columnId}
                className={cn(
                  "px-4 py-3 text-left text-sm font-medium text-foreground",
                  column.sortable && "cursor-pointer select-none hover:bg-muted",
                  column.className
                )}
                onClick={() => column.sortable && handleSort(columnId)}
              >
                <div className="flex items-center gap-2">
                  {typeof column.header === "string" ? (
                    <span>{column.header}</span>
                  ) : (
                    column.header
                  )}
                  {column.sortable && (
                    <span className="text-muted-foreground">
                      {sorting?.column === columnId ? (
                        sorting.direction === "asc" ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )
                      ) : (
                        <ArrowUpDown className="h-4 w-4 opacity-50" />
                      )}
                    </span>
                  )}
                </div>
              </th>
            );
            })}
            {rowActions && <th className="w-12 px-4 py-3"></th>}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => {
            const rowId = selection?.getRowId(row) || String(index);
            const isSelected = isRowSelected(row);
            const actions = rowActions?.(row) || [];

            return (
              <tr
                key={rowId}
                className={cn(
                  "border-b border-border transition-colors",
                  isSelected && "bg-primary/5",
                  onRowClick && "cursor-pointer hover:bg-muted/50",
                  hoveredRow === rowId && "bg-muted/30",
                  rowClassName?.(row)
                )}
                onClick={() => onRowClick?.(row)}
                onMouseEnter={() => setHoveredRow(rowId)}
                onMouseLeave={() => setHoveredRow(null)}
              >
                {selection && (
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleSelectRow(row)}
                      className="rounded border-border"
                    />
                  </td>
                )}
                {columns.map((column, columnIndex) => {
                  const columnId =
                    column.id ?? String(column.accessorKey ?? columnIndex);
                  return (
                  <td
                    key={columnId}
                    className={cn("px-4 py-3 text-sm", column.className)}
                  >
                    {column.cell
                      ? column.cell(row)
                      : column.accessorKey
                      ? String(row[column.accessorKey] ?? "")
                      : ""}
                  </td>
                );
                })}
                {rowActions && actions.length > 0 && (
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="rounded p-1 hover:bg-muted">
                          <MoreVertical className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {actions.map((action, idx) => (
                          <DropdownMenuItem
                            key={idx}
                            onClick={action.onClick}
                            className={cn(
                              action.variant === "destructive" &&
                                "text-destructive focus:text-destructive"
                            )}
                          >
                            {action.icon && (
                              <span className="mr-2 flex items-center">
                                {renderRowActionIcon(action.icon)}
                              </span>
                            )}
                            {action.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-border px-4 py-3">
          <div className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.pageSize + 1} to{" "}
            {Math.min(pagination.page * pagination.pageSize, pagination.total)}{" "}
            of {pagination.total} results
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}












