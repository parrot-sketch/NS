/**
 * Customer Details Page
 * Page for displaying customer details
 */

"use client";

import { useParams, useRouter } from "next/navigation";
import { Edit, Trash2, Users, Mail, Phone, Globe, FileText, ShoppingCart } from "lucide-react";
import { DashboardLayout, ModuleHeader } from "@/components/layout";
import { useCustomer } from "@/features/sales/hooks/useCustomer";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { BreadcrumbItem } from "@/components/layout/types";
import FormSection from "@/components/forms/FormSection";

export default function CustomerDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;

  const { customer, isLoading, error, deleteCustomer, isDeleting } = useCustomer({
    id: customerId,
  });

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Sales", href: "/sales" },
    { label: "Customers", href: "/sales/customers" },
    { label: customer?.displayName || "Customer Details" },
  ];

  const handleDelete = async () => {
    if (!customer) return;
    if (confirm(`Are you sure you want to delete "${customer.displayName}"? This action cannot be undone.`)) {
      try {
        await deleteCustomer();
        router.push("/sales/customers");
      } catch (error) {
        console.error("Failed to delete customer:", error);
      }
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-muted-foreground">Loading customer...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !customer) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-sm text-error">
            {error?.message || "Customer not found"}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ModuleHeader
        title={customer.displayName}
        breadcrumbs={breadcrumbs}
        actions={[
          {
            label: "Edit",
            onClick: () => router.push(`/sales/customers/${customerId}/edit`),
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
                <p className="text-sm font-medium text-foreground">{customer.displayName}</p>
              </div>
              {customer.companyName && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Company Name</label>
                  <p className="text-sm text-foreground">{customer.companyName}</p>
                </div>
              )}
              {(customer.firstName || customer.lastName) && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Primary Contact</label>
                  <p className="text-sm text-foreground">
                    {customer.salutation && `${customer.salutation} `}
                    {customer.firstName} {customer.lastName}
                  </p>
                </div>
              )}
              {customer.companyId && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Company ID</label>
                  <p className="text-sm text-foreground">{customer.companyId}</p>
                </div>
              )}
            </div>
          </FormSection>

          {/* Contact Information */}
          <FormSection title="Contact Information">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {customer.email && (
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Email</label>
                    <p className="text-sm text-foreground">{customer.email}</p>
                  </div>
                </div>
              )}
              {(customer.workPhone || customer.mobilePhone) && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
                    <div className="text-sm text-foreground space-y-1">
                      {customer.workPhone && <div>Work: {customer.workPhone}</div>}
                      {customer.mobilePhone && <div>Mobile: {customer.mobilePhone}</div>}
                    </div>
                  </div>
                </div>
              )}
              {customer.language && (
                <div className="flex items-start gap-3">
                  <Globe className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Language</label>
                    <p className="text-sm text-foreground">{customer.language.toUpperCase()}</p>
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
                <p className="text-sm text-foreground">{customer.currency || "USD"}</p>
              </div>
              {customer.paymentTerms && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Payment Terms</label>
                  <p className="text-sm text-foreground">{customer.paymentTerms}</p>
                </div>
              )}
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium",
                    customer.status === "ACTIVE" && "bg-success/10 text-success",
                    customer.status === "INACTIVE" && "bg-muted text-muted-foreground",
                    customer.status === "SUSPENDED" && "bg-warning/10 text-warning"
                  )}
                >
                  {customer.status}
                </span>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Portal Access</label>
                <p className="text-sm text-foreground">
                  {customer.portalEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>
          </FormSection>

          {/* Notes */}
          {customer.notes && (
            <FormSection title="Notes">
              <p className="text-sm text-foreground whitespace-pre-wrap">{customer.notes}</p>
            </FormSection>
          )}

          {/* Quick Actions */}
          <div className="border-t border-border pt-6">
            <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => router.push(`/sales/orders/new?customerId=${customerId}`)}
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Create Sales Order
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/sales/invoices/new?customerId=${customerId}`)}
              >
                <FileText className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}



