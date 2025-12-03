import GuardedPage from "@/components/auth/GuardedPage";
import DashboardTabs from "@/features/dashboard/components/DashboardTabs";

export default function Home() {
  return (
    <GuardedPage requiredPermissions={["analytics.view"]}>
      <DashboardTabs />
    </GuardedPage>
  );
}
