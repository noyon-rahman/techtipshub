import CommentsTable from "@/components/admin/comments-table";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import ButtonLink from "@/components/ui/button-link";
import { adminCommentsOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { RiArrowLeftLine } from "react-icons/ri";
import { z } from "zod";

const commentsSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(20),
  searchTerm: z.string().optional(),
  within: z.enum(["24h", "7d", "all"]).optional(),
});

export const Route = createFileRoute("/_shell/comments")({
  validateSearch: commentsSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminCommentsOptions(deps)),
  component: CommentsPage,
});

function CommentsPage() {
  useAdminTitle("Comments");

  return (
    <div>
      <AdminPageHeader
        title="Comments"
        description="Every comment across the site, newest first. Read one in full before you decide, and remember that a deletion cannot be undone."
        actions={
          <ButtonLink
            href="/moderation"
            variant="bordered"
            size="sm"
            startContent={<RiArrowLeftLine aria-hidden />}
          >
            Back to moderation
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading comments" />}>
        <CommentsTable />
      </Suspense>
    </div>
  );
}
