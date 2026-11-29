import { absoluteUrl } from "@/lib/seo";

/**
 * Stored article HTML as Markdown, for `/blogs/<slug>.md`, `/llms.txt` and
 * `/llms-full.txt`. Covers what the editor produces: headings, paragraphs,
 * lists, code, quotes, tables, links and images. Anything else is reduced to
 * its text.
 */

const decodeEntities = (text: string) =>
  text
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    .replace(/&amp;/g, "&");

const stripTags = (html: string) => html.replace(/<[^>]+>/g, "");

const attr = (tag: string, name: string) =>
  new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(tag)?.[2] ?? "";

/** Relative links in a body would point nowhere once the text leaves the site. */
const absolute = (href: string) =>
  href.startsWith("/") && !href.startsWith("//") ? absoluteUrl(href) : href;

// Marks list indentation so the leading-space cleanup at the end spares it.
const INDENT = "\u0001";

const tableToMarkdown = (body: string) => {
  const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
    [...row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cell) =>
      stripTags(cell[1]).trim().replace(/\|/g, "\\|"),
    ),
  );
  if (!rows.length) return "";

  const width = Math.max(...rows.map((row) => row.length));
  const line = (cells: string[]) =>
    `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;

  return [
    line(rows[0]),
    line(Array(width).fill("---")),
    ...rows.slice(1).map(line),
  ].join("\n");
};

export const htmlToMarkdown = (html?: string | null) => {
  if (!html) return "";

  // Code and inline code are set aside first so nothing below rewrites them.
  const kept: string[] = [];
  const keep = (md: string) => `\u0000${kept.push(md) - 1}\u0000`;

  let s = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "")
    .replace(
      /<pre\b[^>]*>\s*(?:<code([^>]*)>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi,
      (_, attrs = "", body: string) => {
        const lang = /language-([\w+#-]+)/.exec(attrs)?.[1] ?? "";
        const code = decodeEntities(stripTags(body)).replace(/\n+$/, "");
        return `<p>${keep(`\`\`\`${lang}\n${code}\n\`\`\``)}</p>`;
      },
    )
    // Source whitespace means nothing in HTML; every newline after this is ours.
    .replace(/\s+/g, " ")
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, body: string) =>
      keep(`\`${decodeEntities(stripTags(body))}\``),
    );

  s = s
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const src = attr(tag, "src");
      return src ? `![${attr(tag, "alt")}](${absolute(src)})` : "";
    })
    .replace(
      /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi,
      (_, __, href: string, text: string) => {
        const label = stripTags(text).trim();
        return label ? `[${label}](${absolute(href)})` : "";
      },
    )
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, "_$2_")
    .replace(/<(s|del|strike)\b[^>]*>([\s\S]*?)<\/\1>/gi, "~~$2~~")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(
      /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
      (_, level: string, text: string) =>
        `\n\n${"#".repeat(Number(level))} ${stripTags(text).trim()}\n\n`,
    )
    .replace(/<hr\b[^>]*>/gi, "\n\n---\n\n")
    .replace(
      /<table\b[^>]*>([\s\S]*?)<\/table>/gi,
      (_, body: string) => `\n\n${tableToMarkdown(body)}\n\n`,
    );

  // Innermost lists first, so a nested list is already text when its parent
  // item is built and can be indented under it.
  const innermostList = /<(ul|ol)\b[^>]*>((?:(?!<(?:ul|ol)\b)[\s\S])*?)<\/\1>/i;
  while (innermostList.test(s)) {
    s = s.replace(innermostList, (_, tag: string, body: string) => {
      const ordered = tag.toLowerCase() === "ol";
      const items = [...body.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(
        (item, i) => {
          const marker = ordered ? `${i + 1}.` : "-";
          const pad = INDENT.repeat(marker.length + 1);
          const lines = stripTags(item[1].replace(/<\/p>/gi, "\n"))
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);
          return [`${marker} ${lines[0] ?? ""}`, ...lines.slice(1)].join(
            `\n${pad}`,
          );
        },
      );
      return `\n\n${items.join("\n")}\n\n`;
    });
  }

  s = s.replace(/<\/?(p|div|section|figure|figcaption)\b[^>]*>/gi, "\n\n");

  const innermostQuote =
    /<blockquote\b[^>]*>((?:(?!<blockquote\b)[\s\S])*?)<\/blockquote>/i;
  while (innermostQuote.test(s)) {
    s = s.replace(innermostQuote, (_, body: string) => {
      const lines = body
        .trim()
        .replace(/\n{3,}/g, "\n\n")
        .split("\n")
        .map((line) => (line.trim() ? `> ${line.trim()}` : ">"));
      return `\n\n${lines.join("\n")}\n\n`;
    });
  }

  return decodeEntities(stripTags(s))
    .replace(/^[ \t]+|[ \t]+$/gm, "")
    .replace(new RegExp(INDENT, "g"), " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)])
    .trim();
};
