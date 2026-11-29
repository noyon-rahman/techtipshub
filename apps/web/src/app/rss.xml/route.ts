import { siteConfig } from "@/config/site";
import {
  articlesNewestFirst,
  isPublicArticle,
  shareableHtml,
  summaryOf,
} from "@/lib/ai-index";
import { articlePath } from "@/lib/article-access";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

const FEED_SIZE = 50;

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

// `]]>` is the only sequence that can end a CDATA section early.
const cdata = (html: string) =>
  `<![CDATA[${html.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

export async function GET() {
  const articles = (await articlesNewestFirst()).slice(0, FEED_SIZE);
  const self = absoluteUrl("/rss.xml");
  const built = articles[0]?.updatedAt || articles[0]?.createdAt;

  const items = articles.map((article) => {
    const url = absoluteUrl(articlePath(article.slug));
    const date = article.publishedAt || article.createdAt;
    const author = article.author?.fullName || article.author?.username;

    return [
      "<item>",
      `<title>${escapeXml(article.title)}</title>`,
      `<link>${escapeXml(url)}</link>`,
      `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
      date && `<pubDate>${new Date(date).toUTCString()}</pubDate>`,
      author && `<dc:creator>${escapeXml(author)}</dc:creator>`,
      article.category?.name &&
        `<category>${escapeXml(article.category.name)}</category>`,
      ...(article.tags ?? []).map(
        (tag) => `<category>${escapeXml(tag)}</category>`,
      ),
      `<description>${escapeXml(summaryOf(article))}</description>`,
      // Members-only articles carry their preview, never the full body.
      `<content:encoded>${cdata(
        isPublicArticle(article)
          ? shareableHtml(article)
          : `${shareableHtml(article)}<p><a href="${url}">Read the full article on ${siteConfig.name}</a></p>`,
      )}</content:encoded>`,
      article.coverImage &&
        `<media:content url="${escapeXml(article.coverImage)}" medium="image" />`,
      "</item>",
    ]
      .filter(Boolean)
      .join("\n");
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${escapeXml(siteConfig.name)}</title>
<link>${escapeXml(absoluteUrl("/"))}</link>
<description>${escapeXml(siteConfig.description)}</description>
<language>en-us</language>
<atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml" />
<image><url>${escapeXml(absoluteUrl("/brand/icon-512.png"))}</url><title>${escapeXml(siteConfig.name)}</title><link>${escapeXml(absoluteUrl("/"))}</link></image>
${built ? `<lastBuildDate>${new Date(built).toUTCString()}</lastBuildDate>\n` : ""}${items.join("\n")}
</channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
