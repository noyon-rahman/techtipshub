import FeedBlogs from "@/components/modules/feed";
import SearchCategories from "@/components/modules/search/search-categories";
import SearchEmpty from "@/components/modules/search/search-empty";
import SearchHero from "@/components/modules/search/search-hero";
import SearchPeople from "@/components/modules/search/search-people";
import {
  categorySlug,
  searchBasePath,
  searchFilterFrom,
  searchFilterPath,
  type TSearchFilter,
} from "@/lib/feed-routes";
import { siteCategories } from "@/lib/site-settings";
import { getBlogs } from "@/services/blog";
import { searchPeople } from "@/services/people";
import type { IBlog, ICategory } from "@/types";
import type { IPublicPerson } from "@techtipshub/shared";
import type { Metadata } from "next";

/**
 * `/search?q=<term>&type=<filter>`: people, articles and categories for a term.
 *
 * The screen reads the term and the filter from the URL, so a search is a real
 * address that can be shared and reloaded. The input, the filter tabs and the
 * empty state live above the list; article results reuse the feed list so
 * paging and cards behave the same way.
 */
export const revalidate = 600;

type Props = {
  searchParams: Promise<{ q?: string | string[]; type?: string | string[] }>;
};

/** Articles on the first page; the rest load as the reader scrolls. */
const INITIAL_NUMBERS_OF_BLOGS = "10";

/** Category rows shown in the All view before "See all". */
const CATEGORY_PREVIEW = 4;

/** People shown in the All view before the filter takes over. */
const PEOPLE_PREVIEW = 3;

const first = (raw?: string | string[]) =>
  (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

const termFrom = (raw?: string | string[]) => first(raw);

const filterFrom = (raw?: string | string[]): TSearchFilter =>
  searchFilterFrom(first(raw));

/** A typed name or slug, so "ui" finds "UI/UX" and "web dev" finds "Web Dev". */
const categoryMatches = (category: ICategory, term: string) => {
  const needle = term.trim().toLowerCase();
  if (!needle) return false;

  const slugNeedle = categorySlug(needle);

  return (
    category.name.toLowerCase().includes(needle) ||
    (slugNeedle.length > 0 && categorySlug(category.name).includes(slugNeedle))
  );
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const term = termFrom((await searchParams).q);

  return {
    title: term ? `Search: ${term}` : "Search",
    description: term
      ? `People, articles and categories on TechTipsHub matching "${term}".`
      : "Search people, articles and categories on TechTipsHub.",
    // A result page for an arbitrary string is not a landing page.
    robots: { index: false, follow: true },
    alternates: { canonical: searchBasePath },
  };
}

/** The search screen is a column, not a full page width. */
const SearchFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-5 sm:px-0">
    {children}
  </div>
);

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const term = termFrom(params.q);
  const filter = filterFrom(params.type);

  if (!term) {
    return (
      <SearchFrame>
        <SearchHero term="" filter={filter} />
        <SearchEmpty filter={filter} />
      </SearchFrame>
    );
  }

  const showPeople = filter === "all" || filter === "people";
  const showArticles = filter === "all" || filter === "articles";
  const showCategories = filter === "all" || filter === "categories";

  // Only ask for what the chosen filter can show. `siteCategories` is cached,
  // so the All view does not pay for a second API request on most visits.
  const [allCategories, articleAnswer, peopleAnswer] = await Promise.all([
    showCategories ? siteCategories() : Promise.resolve([] as ICategory[]),
    showArticles
      ? getBlogs({
          searchTerm: term,
          limit: INITIAL_NUMBERS_OF_BLOGS,
          sort: "newest",
        })
      : Promise.resolve(undefined),
    showPeople ? searchPeople(term) : Promise.resolve([] as IPublicPerson[]),
  ]);

  const blogs = showArticles
    ? ((articleAnswer?.data as IBlog[] | undefined) ?? [])
    : [];
  const matchedCategories = showCategories
    ? allCategories.filter((category) => categoryMatches(category, term))
    : [];
  const people = peopleAnswer;
  const shownCategories =
    filter === "all"
      ? matchedCategories.slice(0, CATEGORY_PREVIEW)
      : matchedCategories;
  const shownPeople =
    filter === "all" ? people.slice(0, PEOPLE_PREVIEW) : people;
  const hasResults =
    shownPeople.length > 0 ||
    shownCategories.length > 0 ||
    (showArticles && blogs.length > 0);

  return (
    <SearchFrame>
      <SearchHero term={term} filter={filter} />

      {!hasResults ? (
        <SearchEmpty term={term} filter={filter} />
      ) : (
        <>
          <h1 className="sr-only">Search TechTipsHub</h1>

          {shownPeople.length > 0 && (
            <SearchPeople
              people={shownPeople}
              total={people.length}
              browseAllHref={searchFilterPath(term, "people")}
            />
          )}

          {shownCategories.length > 0 && (
            <SearchCategories
              categories={shownCategories}
              total={matchedCategories.length}
              browseAllHref={searchFilterPath(term, "categories")}
            />
          )}

          {showArticles && blogs.length > 0 && (
            <section aria-labelledby="search-articles-title" className="mt-8">
              <h2 id="search-articles-title" className="tth-label mb-2">
                Articles
              </h2>
              <FeedBlogs
                key={`${filter}:${term}`}
                initialBlogs={blogs}
                searchTerm={term}
                sort="newest"
                showHeader={false}
              />
            </section>
          )}
        </>
      )}
    </SearchFrame>
  );
}
