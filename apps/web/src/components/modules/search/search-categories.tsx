import { browseHref } from "@/components/modules/feed/right-sidebar/category-list";
import { focusRing } from "@/lib/focus-ring";
import type { ICategory } from "@/types";
import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";

interface IProps {
  /** The rows to show. The caller caps the preview. */
  categories: ICategory[];
  /** Every category that matched, including rows not shown. */
  total: number;
  /** Where "See all" goes when more categories matched than this file shows. */
  browseAllHref: string;
}

const countLabel = (count: number) =>
  `${count} ${count === 1 ? "article" : "articles"}`;

/**
 * The category matches for a search term, as a short directory.
 *
 * A list rather than chips: each row can carry its article count, which is
 * what tells a reader whether the topic is worth opening.
 */
const SearchCategories = ({ categories, total, browseAllHref }: IProps) => (
  <section aria-labelledby="search-categories-title" className="mt-8">
    <div className="flex items-baseline justify-between gap-3">
      <h2 id="search-categories-title" className="tth-label">
        Categories
      </h2>
      {total > categories.length && (
        <Link
          href={browseAllHref}
          className="rounded text-xs font-medium text-primary-accessible underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          See all {total}
        </Link>
      )}
    </div>

    <ul className="mt-2 divide-y divide-default/60 overflow-hidden rounded-[10px] border border-default/60 bg-content-1 dark:bg-background">
      {categories.map((category) => (
        <li key={category._id}>
          <Link
            href={browseHref(category)}
            className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-default-50 dark:hover:bg-default-100/40 ${focusRing}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {category.name}
              </span>
              <span className="block text-xs text-default-600">
                {countLabel(category.blogCount ?? 0)}
              </span>
            </span>
            <FiArrowUpRight
              aria-hidden
              className="size-4 shrink-0 text-default-400"
            />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export default SearchCategories;
