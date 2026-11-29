import CategoriesManager from "@/components/admin/categories-manager";
import AdminPageHeader from "@/components/kit/page-header";
import AdminPageSpinner from "@/components/shell/admin-page-spinner";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import ButtonLink from "@/components/ui/button-link";
import { createFileRoute } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import { FiPlus } from "react-icons/fi";

export const Route = createFileRoute("/_shell/categories")({
  component: CategoriesPage,
});

function CategoriesPage() {
  useAdminTitle("Categories");
  const [createRequested, setCreateRequested] = useState(false);

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description="The topics readers filter the feed by. Each row shows how many published articles use it, so you can see what is in use before you change it."
        actions={
          <ButtonLink
            href="/categories"
            size="sm"
            startContent={<FiPlus aria-hidden />}
            hasPopup
            isExpanded={createRequested}
            onClick={(event) => {
              event.preventDefault();
              setCreateRequested(true);
            }}
          >
            New category
          </ButtonLink>
        }
      />
      <Suspense fallback={<AdminPageSpinner label="Loading categories" />}>
        <CategoriesManager
          createRequested={createRequested}
          onCreateRequestedChange={setCreateRequested}
        />
      </Suspense>
    </div>
  );
}
