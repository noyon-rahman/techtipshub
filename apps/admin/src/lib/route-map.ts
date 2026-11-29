import { siteUrl } from "@/lib/blog-routes";

/**
 * The site's admin addresses, translated to this app's.
 *
 * The screens were ported from the site, where the panel lives under `/admin`
 * with its own path names (`manage-blogs`, `manage-users`, `activity-log`).
 * Here the panel is the whole app, so every screen sits at the root. The
 * screens keep the addresses they were written with, and every link and
 * navigation passes through `toAppHref` on its way out, so the two naming
 * schemes cannot drift apart screen by screen.
 *
 * Any other root-relative address belongs to the public site (an article, a
 * member's public profile, a category feed) and is sent there.
 */

const SEGMENTS: [RegExp, string][] = [
  [/^\/admin\/manage-blogs(?=\/|$)/, "/articles"],
  [/^\/admin\/manage-users(?=\/|$)/, "/members"],
  [/^\/admin\/manage-comments(?=\/|$)/, "/comments"],
  [/^\/admin\/bookmarks(?=\/|$)/, "/bookmarks"],
  [/^\/admin\/activity-log(?=\/|$)/, "/activity"],
  [/^\/admin\/?$/, "/dashboard"],
  [/^\/admin(?=\/)/, ""],
];

/** The first segments this app owns. */
const APP_ROOTS = new Set([
  "",
  "dashboard",
  "articles",
  "members",
  "comments",
  "bookmarks",
  "activity",
  "analytics",
  "categories",
  "messages",
  "moderation",
  "newsletter",
  "profile",
  "trash",
  "login",
]);

export interface IAppHref {
  href: string;
  /** False for the public site or another origin: a plain anchor. */
  internal: boolean;
}

export const toAppHref = (raw: string): IAppHref => {
  if (!raw.startsWith("/") || raw.startsWith("//")) {
    // `#hash`, `?query`, `mailto:`, `https://` and the like stay as written.
    return { href: raw, internal: raw.startsWith("#") || raw.startsWith("?") };
  }

  const cut = raw.search(/[?#]/);
  const path = cut === -1 ? raw : raw.slice(0, cut);
  const rest = cut === -1 ? "" : raw.slice(cut);

  for (const [pattern, replacement] of SEGMENTS) {
    if (pattern.test(path)) {
      const mapped = path.replace(pattern, replacement) || "/dashboard";
      return { href: `${mapped}${rest}`, internal: true };
    }
  }

  const root = path.split("/")[1] ?? "";
  if (APP_ROOTS.has(root)) return { href: raw, internal: true };

  return { href: `${siteUrl}${raw}`, internal: false };
};

/** A URL object the way `next/link` accepts one. */
export type THrefInput =
  | string
  | { pathname?: string; query?: Record<string, unknown>; hash?: string };

export const hrefToString = (input: THrefInput): string => {
  if (typeof input === "string") return input;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input.query ?? {})) {
    if (value === undefined || value === null) continue;
    params.set(key, String(value));
  }

  const query = params.toString();
  const hash = input.hash ? `#${input.hash.replace(/^#/, "")}` : "";
  return `${input.pathname ?? ""}${query ? `?${query}` : ""}${hash}`;
};
