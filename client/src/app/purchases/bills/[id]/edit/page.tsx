"use client";

import { useParams } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import BillForm from "@/features/purchases/components/BillForm";

export default function EditBillPage() {
  const params = useParams();
  const billId = params.id as string;

  return (
    <DashboardLayout>
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        <BillForm billId={billId} />
      </div>
    </DashboardLayout>
  );
}

