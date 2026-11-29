import { createFileRoute } from "@tanstack/react-router";
import { RouteSpinner } from "@/components/kit";
import ButtonLink from "@/components/screens/profile/button-link";
import EditArticleScreen from "@/components/screens/composer/edit-article";
import { useAdminArticle } from "@/components/screens/composer/hooks";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { ApiError } from "@/lib/api";
import { manageBlogsPath } from "@/lib/blog-routes";
import { FiArrowLeft } from "react-icons/fi";

/**
 * The admin article editor, inside the admin shell.
 *
 * It is keyed by the article id rather than its slug, so retitling the piece
 * does not change the address the admin is working at. The editor's own bar
 * and publishing rail are offset under the admin top bar rather than the site
 * header.
 *
 * The article is read in the browser, so the screen has the three states the
 * panel always has: waiting, a refusal (a missing or trashed article), and the
 * editor itself.
 */
export const Route = createFileRoute("/_shell/articles_/$id/edit")({
  component: EditArticleRoute,
});

function EditArticleRoute() {
  useAdminTitle("Edit an article");

  const { id } = Route.useParams();
  const article = useAdminArticle(id);

  if (article.isPending) return <RouteSpinner />;

  if (article.isError || !article.data) {
    const error = article.error;
    const missing = error instanceof ApiError && error.status === 404;

    return (
      <div className="mx-auto w-full max-w-read space-y-4">
        <a
          href={manageBlogsPath}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-default-600 transition-colors hover:text-foreground"
        >
          <FiArrowLeft aria-hidden className="size-3.5" />
          All articles
        </a>

        <div className="rounded-xl border border-default/60 bg-default-50/60 px-5 py-6 dark:bg-default-100/5">
          <h1 className="font-[family-name:var(--type-editorial)] text-xl font-semibold tracking-[-0.015em]">
            {missing ? "Article not found" : "The article did not load"}
          </h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-default-600">
            {missing
              ? "This article does not exist, or it is in the trash. Restore it from Trash before editing."
              : (error?.message ??
                "The article request failed. Check that the API is running, then try again.")}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!missing && (
              <button
                type="button"
                onClick={() => void article.refetch()}
                className="inline-flex items-center justify-center rounded-[8px] border border-default-300 px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-default-100"
              >
                Try again
              </button>
            )}
            <ButtonLink href={manageBlogsPath} size="sm">
              Back to articles
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="-mt-6 lg:-mt-8">
      <EditArticleScreen blog={article.data.data} />
    </div>
  );
}
