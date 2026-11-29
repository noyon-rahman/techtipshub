import { siteConfig } from "@/config/site";
import { articleAccessOf, articlePath } from "@/lib/article-access";
import { articlePreviewHtml } from "@/lib/article-preview";
import { allBlogsForBuild, type BlogListRow } from "@/lib/blog-index";
import { categorySlug } from "@/lib/feed-routes";
import { htmlToMarkdown } from "@/lib/markdown";
import { absoluteUrl, excerpt } from "@/lib/seo";
import { siteCategories } from "@/lib/site-settings";

/**
 * Plain-text views of the site for AI search and answer engines: the
 * `/llms.txt` index, `/llms-full.txt`, `/blogs/<slug>.md` and `/rss.xml`.
 *
 * A members-only article is only ever given out as its preview here, the same
 * text a guest sees on the page.
 */

export type ArticleSource = Pick<
  BlogListRow,
  "slug" | "title" | "content" | "createdAt" | "updatedAt" | "tags" | "access"
> & {
  description?: string;
  coverImage?: string;
  author?: { fullName?: string; username?: string };
  category?: { name?: string };
  publishedAt?: string;
};

/** The pages that describe the site itself, in the order a reader needs them. */
export const sitePages = [
  {
    path: "/about",
    title: "About",
    note: "What TechTipsHub covers and the standards articles are held to.",
  },
  {
    path: "/features",
    title: "Features",
    note: "What readers and writers can do on the site.",
  },
  {
    path: "/categories",
    title: "Categories",
    note: "Every topic the articles are filed under.",
  },
  {
    path: "/contact",
    title: "Contact",
    note: "How to reach the editors.",
  },
  {
    path: "/community-guidelines",
    title: "Community guidelines",
    note: "Rules for articles and comments.",
  },
  { path: "/privacy", title: "Privacy policy", note: "" },
  { path: "/terms", title: "Terms of service", note: "" },
] as const;

export const markdownPath = (slug: string) =>
  `/blogs/${encodeURIComponent(slug)}.md`;

export const isPublicArticle = (article: Pick<ArticleSource, "access">) =>
  articleAccessOf(article) === "public";

/** The body a crawler may have: the whole article, or a members-only preview. */
export const shareableHtml = (article: ArticleSource) =>
  isPublicArticle(article)
    ? article.content
    : articlePreviewHtml(article.content);

export const summaryOf = (article: ArticleSource, max = 200) =>
  article.description?.trim() || excerpt(article.content, max);

const day = (value?: string) =>
  value ? new Date(value).toISOString().slice(0, 10) : undefined;

/** One article as a standalone Markdown document. */
export const articleMarkdown = (article: ArticleSource) => {
  const url = absoluteUrl(articlePath(article.slug));
  const author = article.author?.fullName || article.author?.username;
  const published = day(article.publishedAt || article.createdAt);
  const updated = day(article.updatedAt);
  const isPublic = isPublicArticle(article);

  const facts = [
    `- URL: ${url}`,
    author &&
      `- Author: ${author}${
        article.author?.username
          ? ` (${absoluteUrl(`/users/${encodeURIComponent(article.author.username)}`)})`
          : ""
      }`,
    published && `- Published: ${published}`,
    updated && updated !== published && `- Updated: ${updated}`,
    article.category?.name && `- Category: ${article.category.name}`,
    article.tags?.length && `- Tags: ${article.tags.join(", ")}`,
    `- Access: ${isPublic ? "public" : "members only (this file holds the opening section)"}`,
  ].filter(Boolean);

  const summary = summaryOf(article);
  const body = htmlToMarkdown(shareableHtml(article));
  const tail = isPublic
    ? ""
    : `\n\n---\n\nThe rest of this article is for signed-in members. Read it at ${url}`;

  return `# ${article.title}\n\n${summary ? `> ${summary}\n\n` : ""}${facts.join("\n")}\n\n---\n\n${body}${tail}\n`;
};

/** Published articles, newest first. */
export const articlesNewestFirst = async (): Promise<ArticleSource[]> => {
  const { rows } = await allBlogsForBuild();
  const time = (row: ArticleSource) =>
    new Date(row.publishedAt || row.createdAt || 0).getTime();
  return [...(rows as ArticleSource[])].sort((a, b) => time(b) - time(a));
};

/** `/llms.txt`, in the shape described at llmstxt.org. */
export const llmsIndex = async () => {
  const [articles, categories] = await Promise.all([
    articlesNewestFirst(),
    siteCategories(),
  ]);

  const link = (title: string, url: string, note?: string) =>
    `- [${title}](${url})${note ? `: ${note}` : ""}`;

  const sections = [
    `# ${siteConfig.name}`,
    `> ${siteConfig.description}`,
    [
      `${siteConfig.name} is a publication where developers write tutorials, explainers and tool comparisons. Each article below links to a Markdown copy of itself; the HTML page at the same address without \`.md\` is the canonical version to cite.`,
      "Articles are either public or for members only. For a members-only article the Markdown copy holds the opening section, the same text a signed-out visitor sees.",
    ].join("\n\n"),
    `## Site\n\n${sitePages
      .map((page) => link(page.title, absoluteUrl(page.path), page.note))
      .join("\n")}`,
  ];

  const named = categories.filter((category) => categorySlug(category.name));
  if (named.length) {
    sections.push(
      `## Categories\n\n${named
        .map((category) =>
          link(
            category.name,
            absoluteUrl(`/categories/${categorySlug(category.name)}`),
            category.description,
          ),
        )
        .join("\n")}`,
    );
  }

  if (articles.length) {
    sections.push(
      `## Articles\n\n${articles
        .map((article) =>
          link(
            article.title,
            absoluteUrl(markdownPath(article.slug)),
            `${summaryOf(article, 160)}${isPublicArticle(article) ? "" : " (members only)"}`,
          ),
        )
        .join("\n")}`,
    );
  }

  sections.push(
    `## Optional\n\n${[
      link(
        "Full text",
        absoluteUrl("/llms-full.txt"),
        "every article in one Markdown file",
      ),
      link("RSS feed", absoluteUrl("/rss.xml"), "the latest articles"),
      link("Sitemap", absoluteUrl("/sitemap.xml")),
    ].join("\n")}`,
  );

  return `${sections.join("\n\n")}\n`;
};

/** `/llms-full.txt`: the index's articles, each in full Markdown. */
export const llmsFull = async () => {
  const articles = await articlesNewestFirst();
  const head = `# ${siteConfig.name}\n\n> ${siteConfig.description}\n\nSource: ${absoluteUrl("/")}\nIndex: ${absoluteUrl("/llms.txt")}\n`;
  return [head, ...articles.map(articleMarkdown)].join("\n\n---\n\n");
};

/** Plain-text responses that should never be indexed as pages of their own. */
export const textResponse = (
  body: string,
  type: string,
  extra?: Record<string, string>,
) =>
  new Response(body, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "X-Robots-Tag": "noindex, follow",
      ...extra,
    },
  });
