/**
 * Vendor Details Page
 * Page for displaying vendor details
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { Edit, Trash2, Store, Mail, Phone, Globe, FileText, ShoppingCart } from "lucide-react";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import { useSupplier } from "@/features/purchases/hooks/useSupplier";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { BreadcrumbItem } from "@/components/layout/types";
import FormSection from "@/components/forms/FormSection";

export default function VendorDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const vendorId = params.id as string;

  const { supplier, isLoading, error, deleteSupplier, isDeleting } = useSupplier({
    id: vendorId,
  });

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Purchases", href: "/purchases" },
    { label: "Vendors", href: "/purchases/vendors" },
    { label: supplier?.displayName || "Vendor Details" },
  ];

  const handleDelete = async () => {
    if (!supplier) return;
    if (confirm(`Are you sure you want to delete "${supplier.displayName}"? This action cannot be undone.`)) {
      try {
        await deleteSupplier();
        router.push("/purchases/vendors");
      } catch (error) {
        console.error("Failed to delete vendor:", error);
      }
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading vendor...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !supplier) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-error">
            {error?.message || "Vendor not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={supplier.displayName}
        breadcrumbs={breadcrumbs}
        actions={[
          {
            label: "Edit",
            onClick: () => router.push(`/purchases/vendors/${vendorId}/edit`),
            variant: "outline",
            icon: <Edit className="h-4 w-4" />,
          },
          {
            label: "Delete",
            onClick: handleDelete,
            variant: "outline",
            icon: <Trash2 className="h-4 w-4" />,
            disabled: isDeleting,
          },
        ]}
      />
      <div className="p-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Primary Information */}
          <FormSection title="Primary Information">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Display Name</label>
                <p className="text-sm font-medium text-foreground">{supplier.displayName}</p>
              </div>
              {supplier.companyName && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Company Name</label>
                  <p className="text-sm text-foreground">{supplier.companyName}</p>
                </div>
              )}
              {(supplier.firstName || supplier.lastName) && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Primary Contact</label>
                  <p className="text-sm text-foreground">
                    {supplier.salutation && `${supplier.salutation} `}
                    {supplier.firstName} {supplier.lastName}
                  </p>
                </div>
              )}
              {supplier.companyId && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Company ID</label>
                  <p className="text-sm text-foreground">{supplier.companyId}</p>
                </div>
              )}
            </div>
          </FormSection>

          {/* Contact Information */}
          <FormSection title="Contact Information">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {supplier.email && (
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Email</label>
                    <p className="text-sm text-foreground">{supplier.email}</p>
                  </div>
                </div>
              )}
              {(supplier.workPhone || supplier.mobilePhone) && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
                    <div className="text-sm text-foreground space-y-1">
                      {supplier.workPhone && <div>Work: {supplier.workPhone}</div>}
                      {supplier.mobilePhone && <div>Mobile: {supplier.mobilePhone}</div>}
                    </div>
                  </div>
                </div>
              )}
              {supplier.language && (
                <div className="flex items-start gap-3">
                  <Globe className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Language</label>
                    <p className="text-sm text-foreground">{supplier.language.toUpperCase()}</p>
                  </div>
                </div>
              )}
            </div>
          </FormSection>

          {/* Business Settings */}
          <FormSection title="Business Settings">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Currency</label>
                <p className="text-sm text-foreground">{supplier.currency || "USD"}</p>
              </div>
              {supplier.paymentTerms && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Payment Terms</label>
                  <p className="text-sm text-foreground">{supplier.paymentTerms}</p>
                </div>
              )}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
                    supplier.status === "ACTIVE" && "bg-success/10 text-success",
                    supplier.status === "INACTIVE" && "bg-muted text-muted-foreground",
                    supplier.status === "SUSPENDED" && "bg-warning/10 text-warning"
                  )}
                >
                  {supplier.status}
                </span>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Portal Access</label>
                <p className="text-sm text-foreground">
                  {supplier.portalEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>
          </FormSection>

          {/* Notes */}
          {supplier.notes && (
            <FormSection title="Notes">
              <p className="text-sm text-foreground whitespace-pre-wrap">{supplier.notes}</p>
            </FormSection>
          )}

          {/* Quick Actions */}
          <div className="border-t border-border pt-6">
            <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => router.push(`/purchases/orders/new?vendorId=${vendorId}`)}
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Create Purchase Order
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/purchases/bills/new?vendorId=${vendorId}`)}
              >
                <FileText className="h-4 w-4 mr-2" />
                Create Bill
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}




