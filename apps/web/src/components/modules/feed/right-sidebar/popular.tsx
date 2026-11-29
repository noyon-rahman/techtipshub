import Link from "next/link";
import { getBlogs } from "@/services/blog";
import { articlePath } from "@/lib/article-access";
import type { IBlog } from "@/types";

/** Five fits above the fold beside the categories at 900px tall. */
const POPULAR_LIMIT = "5";

/**
 * The rail's reading list: the API's own ranking (votes, comments, views and
 * recency, decided in `blog.ranking.ts`), so the rail never invents an order.
 * It reads the shared, cached list every reader gets, which keeps the rail
 * prerenderable.
 *
 * A failed request drops the section rather than showing a broken one: the
 * rail is a side door, and the feed beside it carries the same articles.
 */
const PopularArticles = async () => {
  const answer = await getBlogs({ limit: POPULAR_LIMIT, sort: "ranking" });
  if (!answer?.success) return null;

  const blogs = (Array.isArray(answer.data) ? answer.data : []) as IBlog[];

  return (
    <section aria-labelledby="rail-popular-title">
      <h2 id="rail-popular-title" className="tth-label">
        Popular now
      </h2>

      {blogs.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-default-600">
          No articles yet. The most read and discussed show here.
        </p>
      ) : (
        <ol className="mt-3 space-y-1">
          {blogs.map((blog, index) => {
            const views = blog.totalViews ?? 0;

            return (
              <li key={blog._id}>
                <Link
                  href={articlePath(blog.slug)}
                  className="group -mx-2 flex gap-2.5 rounded-[6px] px-2 py-2 transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    aria-hidden
                    className="w-3 shrink-0 pt-0.5 text-xs font-medium tabular-nums text-default-600"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-display text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:text-primary-accessible">
                      {blog.title}
                    </span>
                    <span className="mt-1 block truncate text-xs text-default-600">
                      {blog.author?.fullName}
                      {views > 0 && (
                        <>
                          {" · "}
                          <span className="tabular-nums">
                            {views.toLocaleString()}
                          </span>{" "}
                          {views === 1 ? "view" : "views"}
                        </>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default PopularArticles;
