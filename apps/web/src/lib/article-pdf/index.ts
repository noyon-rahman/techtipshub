import type { IBlog } from "@techtipshub/shared";
import { createElement } from "react";

export interface IArticlePdfRequest {
  blog: IBlog;
  content: string;
  siteName: string;
  siteUrl: string;
}

const fileNameFor = (title: string) =>
  `${
    title
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .toLowerCase() || "article"
  }.pdf`;

const minutesFor = (html: string, wordCount?: number) => {
  const words =
    wordCount ??
    html
      .replace(/<[^>]+>/g, " ")
      .split(/\s+/)
      .filter(Boolean).length;
  return words > 0 ? Math.max(1, Math.round(words / 220)) : null;
};

/**
 * Build the article's PDF in the browser and hand it to the reader.
 *
 * react-pdf and the document are loaded here, on the press, so a page view
 * never pays for them. If the web fonts cannot be reached the document is set
 * in the PDF's built-in faces instead of failing: a plainer PDF beats none.
 */
export const downloadArticlePdf = async ({
  blog,
  content,
  siteName,
  siteUrl,
}: IArticlePdfRequest) => {
  const [{ pdf, Font }, { ArticlePdfDocument }, assets, html, theme] =
    await Promise.all([
      import("@react-pdf/renderer"),
      import("./document"),
      import("./assets"),
      import("./html"),
      import("./theme"),
    ]);

  const url = `${siteUrl}/blogs/${encodeURIComponent(blog.slug)}`;
  const images = await assets.loadPdfImages([
    blog.coverImage,
    blog.author?.profilePicture,
    ...html.imageSources(content),
  ]);

  const render = (
    fonts: typeof theme.PDF_FONTS | typeof theme.PDF_FALLBACK_FONTS,
  ) =>
    pdf(
      createElement(ArticlePdfDocument, {
        blog,
        content,
        url,
        siteName,
        siteUrl,
        images,
        fonts,
        minutes: minutesFor(content, blog.wordCount),
      }) as Parameters<typeof pdf>[0],
    ).toBlob();

  let blob: Blob;
  try {
    assets.registerPdfFonts(Font);
    blob = await render(theme.PDF_FONTS);
  } catch {
    assets.registerPdfBasics(Font);
    blob = await render(theme.PDF_FALLBACK_FONTS);
  }

  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileNameFor(blog.title);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 30_000);
};
