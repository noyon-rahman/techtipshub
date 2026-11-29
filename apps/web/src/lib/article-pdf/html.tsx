/* eslint-disable jsx-a11y/alt-text -- react-pdf's Image is a PDF object, not an <img>; it has no alt. */
import { Image, Link, Text, View } from "@react-pdf/renderer";
import type { Styles } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { PDF_COLORS as C, type TPdfFonts } from "./theme";

type Style = Styles[string];

interface IContext {
  fonts: TPdfFonts;
  images: Map<string, string>;
  /** Turns a relative link in the body into one that works from a file. */
  baseUrl: string;
}

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "SECTION",
  "ARTICLE",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "UL",
  "OL",
  "LI",
  "PRE",
  "BLOCKQUOTE",
  "FIGURE",
  "FIGCAPTION",
  "IMG",
  "HR",
  "TABLE",
  "IFRAME",
  "VIDEO",
]);

const isBlock = (node: Node) =>
  node.nodeType === Node.ELEMENT_NODE &&
  BLOCK_TAGS.has((node as Element).tagName);

const absolute = (href: string, base: string) => {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
};

/** Inline content: text and the marks on it, nested the way the HTML nests them. */
const renderInline = (node: Node, ctx: IContext, key: string): ReactNode => {
  if (node.nodeType === Node.TEXT_NODE) {
    // Collapse runs of whitespace the way a browser does.
    return (node.textContent ?? "").replace(/\s+/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const el = node as Element;
  const children = () =>
    Array.from(el.childNodes).map((child, i) =>
      renderInline(child, ctx, `${key}.${i}`),
    );

  switch (el.tagName) {
    case "BR":
      return "\n";
    case "STRONG":
    case "B":
      return (
        <Text key={key} style={{ fontWeight: 600 }}>
          {children()}
        </Text>
      );
    case "EM":
    case "I":
      return (
        <Text key={key} style={{ fontStyle: "italic" }}>
          {children()}
        </Text>
      );
    case "U":
      return (
        <Text key={key} style={{ textDecoration: "underline" }}>
          {children()}
        </Text>
      );
    case "S":
    case "DEL":
    case "STRIKE":
      return (
        <Text key={key} style={{ textDecoration: "line-through" }}>
          {children()}
        </Text>
      );
    case "MARK":
      return (
        <Text key={key} style={{ backgroundColor: "#FCEFD5" }}>
          {children()}
        </Text>
      );
    case "CODE":
    case "KBD":
      return (
        <Text
          key={key}
          style={{
            fontFamily: ctx.fonts.mono,
            fontSize: 8.8,
            backgroundColor: C.panel,
            color: C.ink,
          }}
        >
          {` ${el.textContent ?? ""} `}
        </Text>
      );
    case "A": {
      const href = el.getAttribute("href");
      if (!href || href.startsWith("#"))
        return <Text key={key}>{children()}</Text>;
      return (
        <Link
          key={key}
          src={absolute(href, ctx.baseUrl)}
          style={{ color: C.amberText, textDecoration: "underline" }}
        >
          {children()}
        </Link>
      );
    }
    case "IMG":
    case "SCRIPT":
    case "STYLE":
      return null;
    default:
      return <Text key={key}>{children()}</Text>;
  }
};

const s = {
  p: { marginBottom: 9 } as Style,
  h: (level: number, ctx: IContext): Style => ({
    fontFamily: ctx.fonts.display,
    fontWeight: 600,
    color: C.ink,
    letterSpacing: -0.2,
    lineHeight: 1.25,
    fontSize: level <= 2 ? 15.5 : level === 3 ? 13 : 11.5,
    marginTop: level <= 2 ? 16 : 12,
    marginBottom: 6,
  }),
};

/** Text runs between blocks become one paragraph each. */
const flushInline = (
  run: Node[],
  ctx: IContext,
  key: string,
  style: Style = s.p,
): ReactNode => {
  const hasText = run.some((node) => (node.textContent ?? "").trim() !== "");
  if (!hasText) return null;
  return (
    <Text key={key} style={style}>
      {run.map((node, i) => renderInline(node, ctx, `${key}.${i}`))}
    </Text>
  );
};

const renderImage = (el: Element, ctx: IContext, key: string) => {
  const src = el.getAttribute("src");
  const data = src ? ctx.images.get(src) : undefined;
  if (!data) return null;
  return (
    <Image
      key={key}
      src={data}
      style={{
        maxWidth: "100%",
        maxHeight: 340,
        objectFit: "contain",
        borderRadius: 6,
        marginVertical: 8,
        alignSelf: "center",
      }}
    />
  );
};

const renderList = (
  el: Element,
  ctx: IContext,
  key: string,
  depth: number,
): ReactNode => {
  const ordered = el.tagName === "OL";
  const start = Number(el.getAttribute("start")) || 1;
  const items = Array.from(el.children).filter((li) => li.tagName === "LI");

  return (
    <View key={key} style={{ marginBottom: depth === 0 ? 9 : 2 }}>
      {items.map((li, i) => {
        // Task lists from the editor carry their state on the item.
        const checked = li.getAttribute("data-checked");
        const marker =
          checked !== null
            ? checked === "true"
              ? "[x]"
              : "[ ]"
            : ordered
              ? `${start + i}.`
              : depth === 0
                ? "•"
                : "–";
        return (
          <View
            key={`${key}.${i}`}
            style={{ flexDirection: "row", marginBottom: 3 }}
            wrap
          >
            <Text
              style={{
                width: ordered ? 18 : 12,
                color: C.muted,
                textAlign: ordered ? "right" : "left",
                marginRight: 6,
              }}
            >
              {marker}
            </Text>
            <View style={{ flex: 1 }}>
              {renderBlocks(Array.from(li.childNodes), ctx, `${key}.${i}`, {
                depth: depth + 1,
                paragraph: { marginBottom: 2 },
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const renderTable = (el: Element, ctx: IContext, key: string) => {
  const rows = Array.from(el.querySelectorAll("tr"));
  if (rows.length === 0) return null;
  return (
    <View
      key={key}
      style={{
        borderWidth: 1,
        borderColor: C.hairline,
        borderRadius: 6,
        marginVertical: 8,
      }}
    >
      {rows.map((row, r) => (
        <View
          key={`${key}.${r}`}
          wrap={false}
          style={{
            flexDirection: "row",
            borderTopWidth: r === 0 ? 0 : 1,
            borderColor: C.hairline,
            backgroundColor:
              row.querySelector("th") !== null ? C.panel : undefined,
          }}
        >
          {Array.from(row.children).map((cell, c) => (
            <View
              key={`${key}.${r}.${c}`}
              style={{
                flex: 1,
                padding: 5,
                borderLeftWidth: c === 0 ? 0 : 1,
                borderColor: C.hairline,
              }}
            >
              <Text
                style={{
                  fontSize: 8.5,
                  fontWeight: cell.tagName === "TH" ? 600 : 400,
                }}
              >
                {Array.from(cell.childNodes).map((n, i) =>
                  renderInline(n, ctx, `${key}.${r}.${c}.${i}`),
                )}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

const renderBlock = (
  el: Element,
  ctx: IContext,
  key: string,
  depth: number,
): ReactNode => {
  switch (el.tagName) {
    case "H1":
    case "H2":
    case "H3":
    case "H4":
    case "H5":
    case "H6": {
      const level = Number(el.tagName[1]);
      // Leave the "#" link the page adds out of the text.
      const text = Array.from(el.childNodes).filter(
        (n) =>
          !(n instanceof Element && n.classList.contains("tth-heading-anchor")),
      );
      return (
        <Text key={key} style={s.h(level, ctx)} minPresenceAhead={48}>
          {text.map((n, i) => renderInline(n, ctx, `${key}.${i}`))}
        </Text>
      );
    }
    case "UL":
    case "OL":
      return renderList(el, ctx, key, depth);
    case "PRE": {
      const code = (el.textContent ?? "")
        .replace(/\t/g, "  ")
        .replace(/\n$/, "")
        // The layout engine trims ordinary spaces at the start of a line,
        // which flattens indentation; no-break spaces survive.
        .split("\n")
        .map((line) => line.replace(/^ +/, (m) => " ".repeat(m.length)))
        .join("\n");
      const language = el
        .querySelector("code")
        ?.className.match(/language-([\w+#-]+)/)?.[1];
      return (
        <View
          key={key}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.hairline,
            borderRadius: 6,
            paddingVertical: 8,
            paddingHorizontal: 10,
            marginVertical: 7,
          }}
        >
          {language && language !== "plaintext" && (
            <Text
              style={{
                fontFamily: ctx.fonts.mono,
                fontSize: 7,
                color: C.faint,
                marginBottom: 4,
              }}
            >
              {language}
            </Text>
          )}
          <Text
            style={{
              fontFamily: ctx.fonts.mono,
              fontSize: 8,
              lineHeight: 1.5,
              color: C.ink,
            }}
          >
            {code}
          </Text>
        </View>
      );
    }
    case "BLOCKQUOTE":
      return (
        <View
          key={key}
          style={{
            borderLeftWidth: 2,
            borderColor: C.amber,
            paddingLeft: 12,
            marginVertical: 6,
          }}
        >
          {renderBlocks(Array.from(el.childNodes), ctx, key, {
            depth,
            paragraph: { marginBottom: 5, color: C.muted, fontStyle: "italic" },
          })}
        </View>
      );
    case "FIGURE": {
      const img = el.querySelector("img");
      const caption = el.querySelector("figcaption");
      return (
        <View key={key} wrap={false} style={{ marginVertical: 6 }}>
          {img && renderImage(img, ctx, `${key}.img`)}
          {caption && (
            <Text
              style={{
                fontSize: 8,
                color: C.muted,
                textAlign: "center",
                marginTop: -2,
              }}
            >
              {caption.textContent}
            </Text>
          )}
        </View>
      );
    }
    case "IMG":
      return renderImage(el, ctx, key);
    case "HR":
      return (
        <View
          key={key}
          style={{
            borderTopWidth: 1,
            borderColor: C.hairline,
            marginVertical: 14,
          }}
        />
      );
    case "TABLE":
      return renderTable(el, ctx, key);
    case "IFRAME":
    case "VIDEO": {
      const src =
        el.getAttribute("src") ??
        el.querySelector("source")?.getAttribute("src");
      if (!src) return null;
      const url = absolute(src, ctx.baseUrl);
      return (
        <Text key={key} style={{ ...s.p, fontSize: 9, color: C.muted }}>
          Embedded media:{" "}
          <Link src={url} style={{ color: C.amberText }}>
            {url}
          </Link>
        </Text>
      );
    }
    case "FIGCAPTION":
      return null;
    default:
      // P, DIV, LI content and anything else that holds a mix of both.
      return renderBlocks(Array.from(el.childNodes), ctx, key, { depth });
  }
};

/**
 * A list of sibling nodes: blocks render as blocks, and the inline runs
 * between them become paragraphs. A picture inside a paragraph (the editor
 * does this) ends up as its own block instead of disappearing.
 */
const renderBlocks = (
  nodes: Node[],
  ctx: IContext,
  key: string,
  options: { depth?: number; paragraph?: Style } = {},
): ReactNode[] => {
  const depth = options.depth ?? 0;
  const paragraph = { ...s.p, ...options.paragraph };
  const out: ReactNode[] = [];
  let run: Node[] = [];

  const flush = () => {
    out.push(flushInline(run, ctx, `${key}.t${out.length}`, paragraph));
    run = [];
  };

  nodes.forEach((node, i) => {
    const hasImage =
      node instanceof Element &&
      node.tagName === "P" &&
      node.querySelector("img") !== null;

    if (node instanceof Element && node.tagName === "P" && !hasImage) {
      flush();
      out.push(
        flushInline(Array.from(node.childNodes), ctx, `${key}.${i}`, paragraph),
      );
    } else if (isBlock(node) || hasImage) {
      flush();
      out.push(renderBlock(node as Element, ctx, `${key}.${i}`, depth));
    } else {
      run.push(node);
    }
  });
  flush();

  return out.filter((node) => node !== null);
};

/** The article body, from the editor's HTML. Runs in the browser (DOMParser). */
export const renderArticleHtml = (html: string, ctx: IContext): ReactNode[] => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return renderBlocks(Array.from(doc.body.childNodes), ctx, "b");
};

/** Every picture the body points at, so they can be fetched before rendering. */
export const imageSources = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return Array.from(doc.querySelectorAll("img"))
    .map((img) => img.getAttribute("src") ?? "")
    .filter(Boolean);
};
