import { siteUrl } from "@/lib/blog-routes";

/**
 * The address a reader sees.
 *
 * The panel is a different origin from the site, so every profile link and
 * share address is built from `siteUrl` rather than from the browser's own
 * location, which would point at the admin app.
 */
export const publicProfileUrl = (username: string) =>
  `${siteUrl}/users/${encodeURIComponent(username)}`;
