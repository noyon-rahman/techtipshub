import { articleMarkdown, textResponse } from "@/lib/ai-index";
import { articlePath } from "@/lib/article-access";
import { blogForBuild, blogStaticParams } from "@/lib/blog-index";
import { absoluteUrl } from "@/lib/seo";
import { decodeSlug } from "@/lib/slug";
import { getArticlePage } from "@/services/blog/article-page";

/**
 * `/blogs/<slug>.md`, rewritten here in `next.config.js`. The `Link` header
 * names the HTML page as canonical so search engines do not index this copy.
 */
export const revalidate = 3600;

export const generateStaticParams = blogStaticParams;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const slug = decodeSlug((await params).slug);
  const article =
    (await blogForBuild(slug)) ?? (await getArticlePage(slug)).blog;

  if (!article) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return textResponse(articleMarkdown(article), "text/markdown", {
    Link: `<${absoluteUrl(articlePath(slug))}>; rel="canonical"`,
  });
}
