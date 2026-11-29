import MemberDetail from "@/components/admin/member-detail";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";

export const Route = createFileRoute("/_shell/members/$id")({
  component: MemberDetailPage,
});

function MemberDetailPage() {
  useAdminTitle("Member");
  const { id } = Route.useParams();

  return (
    <div>
      <AdminPageHeader
        title="Member"
        description="What this member has published and who they follow, before you change their account."
      />
      <Suspense fallback={<AdminPageSpinner label="Loading this member" />}>
        <MemberDetail memberId={id} />
      </Suspense>
    </div>
  );
}
