import { SearchIcon } from "@/components/icons";
import {
  categoriesPath,
  searchFilterPath,
  type TSearchFilter,
} from "@/lib/feed-routes";
import Link from "next/link";

interface IProps {
  /** The term that produced no results. Absent on the empty screen. */
  term?: string;
  filter: TSearchFilter;
}

const EMPTY_HINTS: Record<TSearchFilter, string> = {
  all: "Find articles, people and categories by name or topic. Type a term above and press Enter.",
  people: "Find a member by name or handle. Type a term above and press Enter.",
  articles:
    "Find articles by title, topic or author. Type a term above and press Enter.",
  categories: "Find a topic by name. Type a term above and press Enter.",
};

/**
 * The centred state before a search and when one has no results.
 *
 * It carries the one next action that fits: a term to change, or a directory
 * to browse when the term found nothing.
 */
const SearchEmpty = ({ term, filter }: IProps) => {
  const hasTerm = Boolean(term);

  return (
    <div className="flex flex-col items-center px-2 py-20 text-center sm:py-24">
      <SearchIcon className="size-12 text-default-400" />
      <h1 className="mt-5 text-2xl font-semibold tracking-[-0.01em] text-foreground">
        {hasTerm ? `No results for "${term}"` : "Search TechTipsHub"}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-default-600">
        {hasTerm
          ? filter === "people"
            ? "Try a different name or handle."
            : "Try a different term or widen the filter."
          : EMPTY_HINTS[filter]}
      </p>

      {hasTerm && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          <Link
            href={searchFilterPath(undefined, filter)}
            className="rounded font-medium text-foreground underline decoration-default-400 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Clear search
          </Link>
          <Link
            href={categoriesPath}
            className="rounded font-medium text-primary-accessible underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Browse categories
          </Link>
        </div>
      )}
    </div>
  );
};

export default SearchEmpty;
