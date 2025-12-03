import DashboardLayout from "@/components/layout/DashboardLayout";
import PaymentsList from "@/features/purchases/components/PaymentsList";

export default function PaymentsPage() {
  return (
    <DashboardLayout>
      <PaymentsList />
    </DashboardLayout>
  );
}



