import DashboardContent from "@/components/admin/dashboard";
import AdminPageHeader from "@/components/kit/page-header";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { useUser } from "@/context/user.provider";
import { adminOverviewOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";

const greetingForHour = (hour: number) => {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const Route = createFileRoute("/_shell/dashboard")({
  loader: ({ context: { queryClient } }) =>
    void queryClient.prefetchQuery(adminOverviewOptions()),
  component: DashboardPage,
});

function DashboardPage() {
  useAdminTitle("Admin");
  const { user } = useUser();

  const firstName = (user?.fullName ?? "").trim().split(/\s+/)[0];
  const title = firstName
    ? `${greetingForHour(new Date().getHours())}, ${firstName}`
    : "Dashboard";

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <AdminPageHeader
        showHeading
        title={title}
        description={`${today} · Site health, weekly activity, and items needing review.`}
      />
      <DashboardContent />
    </div>
  );
}
