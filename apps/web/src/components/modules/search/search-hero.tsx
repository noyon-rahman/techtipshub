import { SearchIcon } from "@/components/icons";
import {
  SEARCH_FILTERS,
  searchBasePath,
  searchFilterPath,
  type TSearchFilter,
} from "@/lib/feed-routes";
import Link from "next/link";

interface IProps {
  term: string;
  filter: TSearchFilter;
}

/**
 * The search screen's input and filters.
 *
 * A plain GET form so a term is a real URL, shareable and reloadable without
 * client JavaScript. The filter rides along in a hidden field so changing the
 * term keeps the current tab.
 */
const SearchHero = ({ term, filter }: IProps) => (
  <div>
    <form
      action={searchBasePath}
      method="get"
      role="search"
      aria-label="Search TechTipsHub"
      className="relative"
    >
      {filter !== "all" && <input type="hidden" name="type" value={filter} />}

      <label htmlFor="search-page-q" className="sr-only">
        Search articles, people and categories
      </label>
      <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-default-500" />
      <input
        key={term}
        id="search-page-q"
        type="search"
        name="q"
        defaultValue={term}
        placeholder="Search articles, people and categories…"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="h-12 w-full rounded-full border border-default/60 bg-content-1 pl-12 pr-5 text-[0.9375rem] text-foreground outline-none transition-colors placeholder:text-default-500 hover:border-default-300 focus:border-default-300 focus-visible:ring-2 focus-visible:ring-primary"
      />
    </form>

    <nav
      aria-label="Search filters"
      className="mt-4 flex flex-wrap items-center gap-2"
    >
      {SEARCH_FILTERS.map(({ value, label }) => {
        const active = filter === value;

        return (
          <Link
            key={value}
            href={searchFilterPath(term, value)}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-8 items-center rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active
                ? "bg-foreground text-background"
                : "bg-default-100 text-default-700 hover:bg-default-200 hover:text-foreground"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  </div>
);

export default SearchHero;
