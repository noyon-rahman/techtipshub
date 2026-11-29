import ModerationQueue from "@/components/admin/moderation-queue";
import AdminPageHeader from "@/components/kit/page-header";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_shell/moderation")({
  component: ModerationPage,
});

function ModerationPage() {
  useAdminTitle("Moderation");

  return (
    <div>
      <AdminPageHeader
        title="Moderation"
        description="The counts that need a decision, then the three lists behind them. Open an item, keep it or remove it, and the counts follow."
      />
      <ModerationQueue />
    </div>
  );
}
