import ActivityLog from "@/components/admin/activity-log";
import AdminPageHeader from "@/components/kit/page-header";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_shell/activity")({
  component: ActivityPage,
});

function ActivityPage() {
  useAdminTitle("Activity Log");

  return (
    <div>
      <AdminPageHeader
        title="Activity log"
        description="Who did what, newest first, as the API recorded it. Entries are grouped by day, and each one links back to the screen it came from where that route exists."
      />
      <ActivityLog />
    </div>
  );
}
