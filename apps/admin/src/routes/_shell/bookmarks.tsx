import BookmarksTable from "@/components/admin/bookmarks-table";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { adminBookmarksOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { z } from "zod";

const bookmarksSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(20),
  searchTerm: z.string().optional(),
  user: z.string().optional(),
  author: z.string().optional(),
});

export const Route = createFileRoute("/_shell/bookmarks")({
  validateSearch: bookmarksSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminBookmarksOptions(deps)),
  component: BookmarksPage,
});

function BookmarksPage() {
  useAdminTitle("Bookmarks");

  return (
    <div>
      <AdminPageHeader
        title="Bookmarks"
        description="Every article a member has saved, newest save first. Open the article or the member to see either in full."
      />
      <Suspense fallback={<AdminPageSpinner label="Loading bookmarks" />}>
        <BookmarksTable />
      </Suspense>
    </div>
  );
}
