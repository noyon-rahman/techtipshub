/**
 * The feed and its filtered views.
 *
 * The three lists (Recent, For you, Following) are client-side tabs on `/`, so
 * they have no paths of their own. Only the filters that must be linkable and
 * prerenderable get a URL: `/search` and `/categories/<name>`.
 */

/** The feed: the site's front door. */
export const feedPath = "/";

/**
 * The paths for the two filtered views of the feed.
 *
 * The landing page is prerendered, and reading `?search=`/`?category=` there
 * would mean rendering it per request. So a filter is a real URL instead:
 *
 *   /search?q=<term>              articles matching a search term
 *   /categories/<category-name>   one category, newest first
 *
 * Both are their own routes, generated and cached like every other page.
 */

/** Categories whose name survives as a path segment unchanged. */
const isPlainName = (name: string) => /^[a-z0-9][a-z0-9-]*$/.test(name);

/** The slug a category is addressed by: its name, lowercased, hyphenated. */
export const categorySlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** The category's own URL, or the feed when the name cannot be a path. */
export const categoryPath = (name: string) => {
  const slug = categorySlug(name);
  return isPlainName(slug) && slug ? `/categories/${slug}` : feedPath;
};

/** Every category in one place, reachable from the feed's cards and links. */
export const categoriesPath = "/categories";

/** The search screen itself, with no term and no filter. */
export const searchBasePath = "/search";

/** The content a search can be narrowed to. */
export const SEARCH_FILTERS = [
  { value: "all", label: "All" },
  { value: "people", label: "People" },
  { value: "articles", label: "Articles" },
  { value: "categories", label: "Categories" },
] as const;

export type TSearchFilter = (typeof SEARCH_FILTERS)[number]["value"];

/** Any other value is the default, so a hand-edited URL cannot break the page. */
export const searchFilterFrom = (value?: string | null): TSearchFilter =>
  value === "people" || value === "articles" || value === "categories"
    ? value
    : "all";

/** `/search` with the term and filter that produced it. */
export const searchFilterPath = (
  term?: string | null,
  filter: TSearchFilter = "all",
) => {
  const params = new URLSearchParams();
  const trimmed = term?.trim();

  if (trimmed) params.set("q", trimmed);
  if (filter !== "all") params.set("type", filter);

  const query = params.toString();
  return query ? `${searchBasePath}?${query}` : searchBasePath;
};

/** `/search?q=...`, or the feed when there is nothing to search for. */
export const searchPath = (term?: string | null) => {
  const trimmed = term?.trim();
  return trimmed
    ? `${searchBasePath}?q=${encodeURIComponent(trimmed)}`
    : feedPath;
};
