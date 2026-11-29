import UsersTable from "@/components/admin/users-table";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import ButtonLink from "@/components/ui/button-link";
import { adminMembersOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { RiDeleteBinLine } from "react-icons/ri";
import { z } from "zod";

const membersSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(10),
  searchTerm: z.string().optional(),
  sort: z.string().optional(),
  role: z.enum(["User", "Admin"]).optional(),
  status: z.enum(["Active", "Blocked"]).optional(),
});

export const Route = createFileRoute("/_shell/members")({
  validateSearch: membersSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminMembersOptions(deps)),
  component: MembersPage,
});

function MembersPage() {
  useAdminTitle("Members");

  return (
    <div>
      <AdminPageHeader
        title="Members"
        description="Search by name, username or email, filter by role and status, then open a member before changing their account."
        actions={
          <ButtonLink
            href="/trash"
            variant="bordered"
            size="sm"
            startContent={<RiDeleteBinLine aria-hidden />}
          >
            Deleted accounts
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading members" />}>
        <UsersTable />
      </Suspense>
    </div>
  );
}
