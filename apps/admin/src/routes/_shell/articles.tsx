import BlogsTable from "@/components/admin/blogs-table";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import ButtonLink from "@/components/ui/button-link";
import { adminNewBlogPath } from "@/lib/blog-routes";
import { adminBlogsOptions } from "@/queries/admin";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import { FiPlus } from "react-icons/fi";
import { z } from "zod";

const articlesSearch = z.object({
  page: z.number().int().min(1).catch(1),
  limit: z.number().int().min(1).max(100).catch(10),
  searchTerm: z.string().optional(),
  sort: z.string().optional(),
  category: z.string().optional(),
  author: z.string().optional(),
  status: z.string().optional(),
});

export const Route = createFileRoute("/_shell/articles")({
  validateSearch: articlesSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    void queryClient.prefetchQuery(adminBlogsOptions(deps)),
  component: ArticlesPage,
});

function ArticlesPage() {
  useAdminTitle("Articles");

  return (
    <div>
      <AdminPageHeader
        title="Articles"
        description="Every article, newest first. Open one to read it, jump to the editor, or remove it with a reason. Drafts are articles written for a member but not published yet. Removed articles move to Trash, where you can restore them or delete them for good."
        actions={
          <ButtonLink
            href={adminNewBlogPath}
            size="sm"
            startContent={<FiPlus aria-hidden />}
          >
            Write an article
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading articles" />}>
        <BlogsTable />
      </Suspense>
    </div>
  );
}
