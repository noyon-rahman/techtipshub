import CategoryButton from "@/components/ui/category-button";
import { categoryPath, categoriesPath, searchPath } from "@/lib/feed-routes";
import type { ICategory } from "@/types";
import Link from "next/link";

/**
 * How many categories the rail shows before it points at the full list.
 * Six ranked rows with their bars fill the rail without pushing the newsletter
 * out of view, and `/categories` holds the rest.
 */
export const FEED_CATEGORY_LIMIT = 6;

/**
 * The categories the feed shows: the ones with the most published articles
 * first, then alphabetical, so a busy category never hides behind an empty
 * one. The API returns the whole list, so the cap is applied here rather than
 * asking for a page the API would answer from the same query.
 */
export const topCategories = (
  categories: ICategory[],
  limit = FEED_CATEGORY_LIMIT,
) =>
  [...categories]
    .sort(
      (a, b) =>
        (b.blogCount ?? 0) - (a.blogCount ?? 0) || a.name.localeCompare(b.name),
    )
    .slice(0, limit);

/** The category's own page, or the search that covers a name without a slug. */
export const browseHref = (category: Pick<ICategory, "name">) => {
  const path = categoryPath(category.name);
  return path === "/" ? searchPath(category.name) : path;
};

/**
 * One ranked category: its place, its name, its count and a bar for its share
 * of the busiest topic. The bar is the count twice, so a reader who cannot see
 * it still has the number and the link.
 */
export const CategoryRow = ({
  category,
  active,
  rank,
  largest,
}: {
  category: ICategory;
  active: boolean;
  rank: number;
  largest: number;
}) => {
  const count = category.blogCount ?? 0;
  const share = largest > 0 ? Math.round((count / largest) * 100) : 0;

  return (
    <li>
      <Link
        href={browseHref(category)}
        aria-current={active ? "page" : undefined}
        className={`group -mx-2 block rounded-[6px] px-2 py-2 transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          active ? "bg-default-100" : ""
        }`}
      >
        <span className="flex items-baseline gap-2.5">
          <span
            aria-hidden
            className="w-3 shrink-0 text-[11px] font-medium tabular-nums text-default-500"
          >
            {rank}
          </span>
          <span
            className={`min-w-0 flex-1 truncate text-sm ${
              active
                ? "font-semibold text-foreground"
                : "font-medium text-default-700 group-hover:text-foreground"
            }`}
          >
            {category.name}
          </span>
          <span
            className="shrink-0 text-xs tabular-nums text-default-600"
            aria-hidden
          >
            {count > 0 ? count : "None"}
          </span>
        </span>

        {count > 0 && (
          <span
            aria-hidden
            className="ml-[1.375rem] mt-1.5 block h-1 overflow-hidden rounded-full bg-default-100"
          >
            <span
              className="block h-full rounded-full bg-primary/70"
              style={{ width: `${Math.max(share, 5)}%` }}
            />
          </span>
        )}

        <span className="sr-only">
          {count > 0
            ? `${count} ${count === 1 ? "article" : "articles"}`
            : "No articles yet"}
        </span>
      </Link>
    </li>
  );
};

/**
 * The rail's categories section: a ranked list, not a tag cloud.
 *
 * The heading and the count bars give the rail a shape to scan, and the one
 * link at the foot points at the full directory. Capping the list keeps the
 * newsletter from being pushed out of the rail.
 */
const Categories = ({
  categories,
  activeCategory,
}: {
  categories: ICategory[];
  /** The category whose page is open, so the row keeps its place. */
  activeCategory?: string;
}) => {
  const shown = topCategories(categories);
  const largest = shown.reduce(
    (max, category) => Math.max(max, category.blogCount ?? 0),
    0,
  );

  return (
    <section aria-labelledby="feed-categories-title">
      <h2 id="feed-categories-title" className="text-sm font-semibold">
        Top categories
      </h2>

      {shown.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-default-600">
          No categories yet. They appear here as articles are published.
        </p>
      ) : (
        <>
          <ul className="mt-2">
            {shown.map((category, index) => (
              <CategoryRow
                key={category._id}
                category={category}
                active={activeCategory === category.name}
                rank={index + 1}
                largest={largest}
              />
            ))}
          </ul>
          <Link
            href={categoriesPath}
            className="mt-2 inline-block rounded text-xs font-medium text-primary-accessible underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            All categories
          </Link>
        </>
      )}
    </section>
  );
};

/**
 * The same list as chips, for the places that have no rail: the mobile
 * categories page. Chips come from `CategoryButton`, the app's one category
 * control, so a category looks the same wherever it appears.
 */
export const CategoryChips = ({
  categories,
  activeCategory,
}: {
  categories: ICategory[];
  activeCategory?: string;
}) => {
  const shown = topCategories(categories, categories.length);

  if (shown.length === 0) {
    return (
      <p className="rounded-[10px] border border-default/60 px-6 py-10 text-center text-sm text-default-600">
        No categories yet. They appear here as articles are published.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((category) => (
        <CategoryButton
          key={category._id}
          {...category}
          active={activeCategory === category.name}
        />
      ))}
    </div>
  );
};

export default Categories;
