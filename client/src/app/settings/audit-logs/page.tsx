import DashboardLayout from "@/components/layout/DashboardLayout";
import AuditLogsList from "@/features/settings/components/AuditLogsList";

export default function AuditLogsPage() {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-6xl">
        <AuditLogsList />
      </div>
    </DashboardLayout>
  );
}



