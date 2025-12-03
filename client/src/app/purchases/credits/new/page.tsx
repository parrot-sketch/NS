import DashboardLayout from "@/components/layout/DashboardLayout";
import ModuleHeader from "@/components/layout/ModuleHeader";

export default function NewVendorCreditPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <ModuleHeader
          title="New Vendor Credit"
          description="Capture credits or returns from vendors and apply them to your bills."
        />

        <div className="rounded-lg border border-dashed border-border bg-card/60 p-8 text-center space-y-3">
          <p className="text-lg font-medium text-foreground">
            Vendor credit editor is coming next
          </p>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            The backend workflow is already wired. We&apos;ll add a full vendor credit form here
            to capture inventory returns and financial-only credits in a branded, guided flow.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}


