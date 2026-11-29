import AdminComposer from "@/components/admin/admin-composer";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_shell/articles_/new")({
  component: NewArticleRoute,
});

function NewArticleRoute() {
  useAdminTitle("Write an article");

  return (
    <div className="-mt-6 lg:-mt-8">
      <AdminComposer />
    </div>
  );
}
