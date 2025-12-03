import { Suspense } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import BillsList from "@/features/purchases/components/BillsList";

function BillsListContent() {
  return <BillsList />;
}

export default function BillsPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="p-6">Loading bills...</div>}>
        <BillsListContent />
      </Suspense>
    </DashboardLayout>
  );
}



