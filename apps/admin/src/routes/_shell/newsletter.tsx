import NewsletterManager from "@/components/admin/newsletter";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";

export const Route = createFileRoute("/_shell/newsletter")({
  component: NewsletterPage,
});

function NewsletterPage() {
  useAdminTitle("Newsletter");

  return (
    <div>
      <AdminPageHeader
        title="Newsletter"
        description="The monthly roundup: who receives it, and the issues sent so far. An issue is built from articles the site already has, checked as a test copy, then sent in batches."
      />
      <Suspense fallback={<AdminPageSpinner label="Loading the newsletter" />}>
        <NewsletterManager />
      </Suspense>
    </div>
  );
}
