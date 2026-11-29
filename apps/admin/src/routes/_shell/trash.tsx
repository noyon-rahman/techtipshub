import TrashManager from "@/components/admin/trash-manager";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import ButtonLink from "@/components/ui/button-link";
import { adminTrashedBlogsOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { RiArrowLeftLine } from "react-icons/ri";
import { z } from "zod";

const trashSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(10),
  searchTerm: z.string().optional(),
  tab: z.enum(["articles", "members"]).catch("articles"),
});

export const Route = createFileRoute("/_shell/trash")({
  validateSearch: trashSearch,
  loaderDeps: ({ search: { page, limit, searchTerm } }) => ({
    page,
    limit,
    searchTerm,
  }),
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminTrashedBlogsOptions(deps)),
  component: TrashPage,
});

function TrashPage() {
  useAdminTitle("Trash");

  return (
    <div>
      <AdminPageHeader
        title="Trash"
        description="Articles and accounts that were removed but can still come back. A restore does not bring back the comments, views and votes that went with the item."
        actions={
          <ButtonLink
            href="/articles"
            variant="bordered"
            size="sm"
            startContent={<RiArrowLeftLine aria-hidden />}
          >
            Articles
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading the trash" />}>
        <TrashManager />
      </Suspense>
    </div>
  );
}
