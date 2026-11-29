/**
 * The addresses the shell needs, in one place.
 *
 * The panel is its own app, so its screens sit at the app root. The public
 * site is a different origin, read from `VITE_SITE_URL`, and every "back to
 * the site" link and every article opened from the search palette goes
 * through it.
 */

/** The public site. Never hard-coded twice. */
export const siteUrl = (
  import.meta.env.VITE_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

/** The admin article list, which the account menus call "Your articles". */
export const manageBlogsPath = "/articles";

/** Same address, as imported by the web's admin-composer. */
export const adminManageBlogsPath = "/articles";

/** The admin composer. */
export const newArticlePath = "/articles/new";

/** A published article on the public site. */
export const publicBlogPath = (slug: string) =>
  `${siteUrl}/blogs/${encodeURIComponent(slug)}`;

/** An article's edit page. */
export const adminEditBlogPath = (id: string) => `/articles/${id}/edit`;

/** The admin new article page. */
export const adminNewBlogPath = "/articles/new";

/** A category page on the public site. */
export const categoryPath = (name: string) =>
  `${siteUrl}/categories/${encodeURIComponent(name.toLowerCase().replace(/\s+/g, "-"))}`;

/** A member's public profile. */
export const publicProfilePath = (username: string) =>
  `${siteUrl}/users/${encodeURIComponent(username)}`;

/** A tag search on the public site. */
export const searchPath = (term?: string | null) => {
  const trimmed = term?.trim();
  return trimmed
    ? `${siteUrl}/search?q=${encodeURIComponent(trimmed)}`
    : siteUrl;
};
