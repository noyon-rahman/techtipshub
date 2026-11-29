import AdminAnalytics from "@/components/admin/analytics";
import AdminPageHeader from "@/components/kit/page-header";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_shell/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  useAdminTitle("Analytics");

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        description="Where readers go and who writes what they read. Every figure comes from the admin overview and activity endpoints."
      />
      <AdminAnalytics />
    </div>
  );
}
