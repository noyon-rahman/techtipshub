import { articleAccessOf } from "./blog.constant";

// Guests never receive a members-only body: `sendResponse` runs every answer
// through `lockMembersOnlyContent`. Keep the cut in step with apps/web/src/lib/article-preview.ts.

const PREVIEW_PARAGRAPHS = 3;
const FALLBACK_PREVIEW_WORDS = 120;

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

/** The body up to the end of its `paragraphs`-th top-level `<p>`, or null. */
const leadingParagraphs = (html: string, paragraphs: number) => {
  const tags =
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g;
  const stack: string[] = [];
  let closed = 0;
  let match: RegExpExecArray | null;

  while ((match = tags.exec(html)) !== null) {
    const closing = match[1] === "/";
    const name = match[2].toLowerCase();
    const selfClosing = match[3] === "/" || VOID_ELEMENTS.has(name);

    if (closing) {
      if (name === "p" && stack.length === 1 && stack[0] === "p") {
        const cut = match.index + match[0].length;
        if (!html.slice(cut).trim()) return null;

        closed += 1;
        if (closed >= paragraphs) return html.slice(0, cut);
      }
      const open = stack.lastIndexOf(name);
      if (open !== -1) stack.length = open;
      continue;
    }

    if (!selfClosing) stack.push(name);
  }

  return null;
};

/** The first `words` words, with every element still open at the cut closed. */
const leadingWords = (html: string, words: number) => {
  const tokens = /<[^>]*>|[^\s<]+/g;
  const open: string[] = [];
  let seen = 0;
  let end = html.length;
  let match: RegExpExecArray | null;

  while ((match = tokens.exec(html)) !== null) {
    const token = match[0];

    if (token.startsWith("<")) {
      const name = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/
        .exec(token)?.[1]
        ?.toLowerCase();
      if (!name) continue;

      if (token[1] === "/") {
        const index = open.lastIndexOf(name);
        if (index !== -1) open.length = index;
      } else if (!token.endsWith("/>") && !VOID_ELEMENTS.has(name)) {
        open.push(name);
      }
      continue;
    }

    seen += 1;
    if (seen > words) {
      end = match.index;
      break;
    }
  }

  const closers = open
    .slice()
    .reverse()
    .map((name) => `</${name}>`)
    .join("");

  return `${html.slice(0, end).trimEnd()}${closers}`;
};

export const articlePreview = (html: string) =>
  leadingParagraphs(html, PREVIEW_PARAGRAPHS) ??
  leadingWords(html, FALLBACK_PREVIEW_WORDS);

type TArticleLike = {
  slug: string;
  content: string;
  access?: string;
};

// Comments have `content` but no slug; categories have a slug but no `content`.
const isArticle = (value: Record<string, unknown>): value is TArticleLike =>
  typeof value.slug === "string" && typeof value.content === "string";

// A row with no `access` (older row, or a projection without it) counts as members only.
export const lockMembersOnlyContent = <T>(data: T): T => {
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(visit);
    if (!value || typeof value !== "object") return value;

    const row = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(row)) out[key] = visit(child);

    if (isArticle(row) && articleAccessOf(row.access as never) !== "public") {
      out.content = articlePreview(row.content);
      out.isLocked = true;
      out.wordCount = row.content
        .replace(/<[^>]+>/g, " ")
        .split(/\s+/)
        .filter(Boolean).length;
    }

    return out;
  };

  // Serialise first so Mongoose documents reach the walker as plain JSON.
  return visit(JSON.parse(JSON.stringify(data ?? null))) as T;
};
