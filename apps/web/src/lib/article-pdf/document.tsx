/* eslint-disable jsx-a11y/alt-text -- react-pdf's Image is a PDF object, not an <img>; it has no alt. */
import {
  Document,
  Image,
  Link,
  Page,
  Path,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { IBlog } from "@techtipshub/shared";
import { renderArticleHtml } from "./html";
import { PDF_COLORS as C, type TPdfFonts } from "./theme";

export interface IArticlePdfInput {
  blog: IBlog;
  /** The full body; for a members-only article it comes from the reader's session. */
  content: string;
  url: string;
  siteName: string;
  siteUrl: string;
  images: Map<string, string>;
  fonts: TPdfFonts;
  minutes: number | null;
}

/** A4 in points. */
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56;

const longDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

/**
 * Lift a single line of text so its capitals, not its line box, sit on the
 * centre of the row. react-pdf centres the box, and the glyphs ride low in it:
 * measured at 10x scale against the logo tile, Fraunces sits 0.09em low and
 * Inter 0.12em. A bottom margin of twice that moves the centre up by exactly
 * the offset without changing the row's height.
 */
const lift = (fontSize: number, face: "display" | "text") => ({
  lineHeight: 1,
  marginBottom: fontSize * (face === "display" ? 0.18 : 0.24),
});

/** The logo tile from `public/brand/icon.svg`, drawn as vectors so it stays sharp. */
const BrandMark = ({
  size,
  inverse = false,
}: {
  size: number;
  /** Ink tile with an amber letter, for use on an amber ground. */
  inverse?: boolean;
}) => (
  <Svg width={size} height={size} viewBox="0 0 128 128">
    <Rect width="128" height="128" rx="28" fill={inverse ? C.night : C.amber} />
    <Path
      d="M28 32H88L100 44V50H73V96H67L55 84V50H28V32Z"
      fill={inverse ? C.amber : C.night}
    />
    <Rect
      x="82"
      y="78"
      width="18"
      height="18"
      rx="3"
      fill={inverse ? C.amber : C.night}
    />
  </Svg>
);

/**
 * The wordmark from `public/brand/logo-light.svg`: tile, "TechTips" in ink with
 * "Hub" in amber, and the tagline. `onAmber` swaps to the all-ink version for
 * the amber band.
 */
const Wordmark = ({
  fonts,
  size = 1,
  onAmber = false,
}: {
  fonts: TPdfFonts;
  size?: number;
  onAmber?: boolean;
}) => {
  const nameSize = 15 * size;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <BrandMark size={28 * size} inverse={onAmber} />
      <View style={{ marginLeft: 8 * size }}>
        <Text
          style={{
            fontFamily: fonts.display,
            fontWeight: 700,
            fontSize: nameSize,
            letterSpacing: -0.35,
            lineHeight: 1,
            color: C.night,
          }}
        >
          TechTips
          <Text style={{ color: onAmber ? C.night : C.amberText }}>Hub</Text>
        </Text>
        <Text
          style={{
            fontFamily: fonts.text,
            fontWeight: 600,
            fontSize: 5.6 * size,
            letterSpacing: 1.1,
            lineHeight: 1,
            marginTop: 3.5 * size,
            color: onAmber ? C.night : C.muted,
          }}
        >
          WRITING FOR BUILDERS
        </Text>
      </View>
    </View>
  );
};

/** The writer's photo, or their initial on a warm disc when there is none. */
const Avatar = ({
  src,
  name,
  size,
}: {
  src?: string;
  name: string;
  size: number;
}) =>
  src ? (
    <Image
      src={src}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: C.panel,
        borderWidth: 0.75,
        borderColor: C.hairline,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.42, color: C.ink, lineHeight: 1 }}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );

const makeStyles = (fonts: TPdfFonts) =>
  StyleSheet.create({
    /* Cover and back page: a plain white sheet, laid out edge to edge. */
    sheet: {
      backgroundColor: "#FFFFFF",
      color: C.ink,
      fontFamily: fonts.text,
      padding: 0,
    },
    label: {
      fontSize: 7,
      fontWeight: 600,
      letterSpacing: 0.2,
      color: C.faint,
      marginBottom: 4,
      lineHeight: 1.2,
    },
    value: { fontSize: 9.5, color: C.ink, lineHeight: 1.35 },

    /* Article pages. */
    page: {
      paddingTop: 66,
      paddingBottom: 66,
      paddingHorizontal: 62,
      fontFamily: fonts.text,
      fontSize: 10,
      lineHeight: 1.62,
      color: C.body,
      backgroundColor: "#FFFFFF",
    },
    runningHead: {
      position: "absolute",
      top: 26,
      left: 62,
      right: 62,
      height: 24,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottomWidth: 0.75,
      borderColor: C.hairline,
    },
    footer: {
      // Placed from the top: a fixed View anchored with `bottom` was laid out
      // off the page.
      position: "absolute",
      top: PAGE_H - 46,
      left: 62,
      right: 62,
      height: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    chrome: { fontSize: 7.5, color: C.faint, ...lift(7.5, "text") },
    opening: {
      paddingBottom: 14,
      marginBottom: 18,
      borderBottomWidth: 0.75,
      borderColor: C.hairline,
    },
    openingTitle: {
      fontFamily: fonts.display,
      fontWeight: 600,
      fontSize: 19,
      lineHeight: 1.2,
      letterSpacing: -0.3,
      color: C.ink,
    },
    openingMeta: { marginTop: 5, fontSize: 8.5, color: C.muted },
  });

/**
 * The article as a document someone keeps.
 *
 * Three parts, as a printed piece would have: a cover led by the article's own
 * picture, the article set in the site's faces with a running head and page
 * numbers, and a back page that credits the writer and closes on the brand.
 */
export const ArticlePdfDocument = ({
  blog,
  content,
  url,
  siteName,
  siteUrl,
  images,
  fonts,
  minutes,
}: IArticlePdfInput) => {
  const styles = makeStyles(fonts);
  const author = blog.author;
  const authorName = author?.fullName || author?.username || "A member";
  const firstName = author?.fullName?.split(" ")[0];
  const published = longDate(blog.publishedAt ?? blog.createdAt);
  const saved = longDate(new Date().toISOString());
  const cover = blog.coverImage ? images.get(blog.coverImage) : undefined;
  const avatar = author?.profilePicture
    ? images.get(author.profilePicture)
    : undefined;
  const host = siteUrl.replace(/^https?:\/\//, "");
  const profileUrl = author?.username
    ? `${siteUrl}/users/${encodeURIComponent(author.username)}`
    : siteUrl;
  const year = new Date().getFullYear();
  const authorLine = [
    author?.username ? `@${author.username}` : null,
    author?.designation || null,
  ]
    .filter(Boolean)
    .join("  ·  ");

  const coverHeight = 372;

  return (
    <Document
      title={blog.title}
      author={authorName}
      subject={blog.description || `An article on ${siteName}`}
      keywords={blog.tags?.join(", ")}
      creator={siteName}
      producer={siteName}
      language="en"
    >
      {/* ── Cover ─────────────────────────────────────────────── */}
      <Page size="A4" style={styles.sheet}>
        {/* The article's own picture, edge to edge; without one, a warm
            field carrying the mark, so the page keeps its proportions. */}
        {cover ? (
          <Image
            src={cover}
            style={{ width: PAGE_W, height: coverHeight, objectFit: "cover" }}
          />
        ) : (
          <View
            style={{
              width: PAGE_W,
              height: coverHeight,
              backgroundColor: C.panel,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BrandMark size={96} />
          </View>
        )}
        <View style={{ height: 4, backgroundColor: C.amber }} />

        <View
          style={{
            flex: 1,
            paddingHorizontal: MARGIN,
            paddingTop: 34,
            paddingBottom: 36,
            justifyContent: "space-between",
          }}
        >
          <View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              {blog.category?.name && (
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: 600,
                    color: C.amberText,
                    ...lift(9, "text"),
                  }}
                >
                  {blog.category.name}
                </Text>
              )}
              {blog.category?.name && minutes && (
                <View
                  style={{
                    width: 3,
                    height: 3,
                    borderRadius: 1.5,
                    backgroundColor: C.hairline,
                    marginHorizontal: 8,
                  }}
                />
              )}
              {minutes && (
                <Text
                  style={{ fontSize: 9, color: C.muted, ...lift(9, "text") }}
                >
                  {minutes} min read
                </Text>
              )}
            </View>

            <Text
              style={{
                fontFamily: fonts.display,
                fontWeight: 600,
                fontSize: 30,
                lineHeight: 1.14,
                letterSpacing: -0.5,
                color: C.ink,
              }}
            >
              {blog.title}
            </Text>
            {blog.description && (
              <Text
                style={{
                  marginTop: 12,
                  fontSize: 11,
                  lineHeight: 1.55,
                  color: C.muted,
                  maxLines: 3,
                  textOverflow: "ellipsis",
                }}
              >
                {blog.description}
              </Text>
            )}

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 22,
              }}
            >
              <Avatar src={avatar} name={authorName} size={36} />
              <View style={{ marginLeft: 10 }}>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: C.ink,
                    lineHeight: 1.2,
                  }}
                >
                  {authorName}
                </Text>
                <Text
                  style={{
                    fontSize: 8.5,
                    color: C.muted,
                    lineHeight: 1.3,
                    marginTop: 1,
                  }}
                >
                  {[authorLine, published].filter(Boolean).join("  ·  ")}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderTopWidth: 0.75,
              borderColor: C.hairline,
              paddingTop: 16,
            }}
          >
            <Wordmark fonts={fonts} size={0.9} />
            <Link
              src={url}
              style={{
                fontSize: 8.5,
                color: C.muted,
                textDecoration: "none",
                ...lift(8.5, "text"),
              }}
            >
              {host}
            </Link>
          </View>
        </View>
      </Page>

      {/* ── The article ───────────────────────────────────────── */}
      <Page size="A4" style={styles.page}>
        {/* The repeating parts go first: placed after a long body they never
            reached the pages. The footer draws through `render` as a whole: a
            plain Text beside a `render` Text in a fixed View was dropped. Page
            numbers count the article only. */}
        <View
          fixed
          style={styles.footer}
          // react-pdf passes `totalPages` to View too; its types only list it on Text.
          render={(props) => {
            const { pageNumber, totalPages } = props as unknown as {
              pageNumber: number;
              totalPages: number;
            };
            return (
              <>
                <Text style={styles.chrome}>{`${authorName}  ·  ${host}`}</Text>
                <Text style={styles.chrome}>
                  {`${pageNumber - 1} / ${Math.max(1, totalPages - 2)}`}
                </Text>
              </>
            );
          }}
        />
        <View fixed style={styles.runningHead}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <BrandMark size={12} />
            <Text
              style={{
                marginLeft: 6,
                fontFamily: fonts.display,
                fontWeight: 600,
                fontSize: 8.5,
                color: C.ink,
                ...lift(8.5, "display"),
              }}
            >
              {siteName}
            </Text>
          </View>
          <Text style={[styles.chrome, { maxWidth: 330, textAlign: "right" }]}>
            {blog.title}
          </Text>
        </View>

        <View style={styles.opening} wrap={false}>
          {blog.category?.name && (
            <Text
              style={{
                fontSize: 8,
                fontWeight: 600,
                color: C.amberText,
                marginBottom: 4,
              }}
            >
              {blog.category.name}
            </Text>
          )}
          <Text style={styles.openingTitle}>{blog.title}</Text>
          <Text style={styles.openingMeta}>
            {[authorName, published, minutes ? `${minutes} min read` : null]
              .filter(Boolean)
              .join("  ·  ")}
          </Text>
        </View>

        <View>
          {renderArticleHtml(content, { fonts, images, baseUrl: url })}
        </View>
      </Page>

      {/* ── Back page ─────────────────────────────────────────── */}
      <Page size="A4" style={styles.sheet}>
        <View
          style={{
            flex: 1,
            paddingHorizontal: MARGIN,
            paddingTop: 54,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: 14,
              borderBottomWidth: 0.75,
              borderColor: C.hairline,
            }}
          >
            <Text
              style={{
                fontSize: 8,
                fontWeight: 600,
                color: C.faint,
                ...lift(8, "text"),
              }}
            >
              About the writer
            </Text>
            <BrandMark size={14} />
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 26,
            }}
          >
            <Avatar src={avatar} name={authorName} size={64} />
            <View style={{ marginLeft: 16, flex: 1 }}>
              <Text
                style={{
                  fontFamily: fonts.display,
                  fontWeight: 600,
                  fontSize: 22,
                  letterSpacing: -0.3,
                  lineHeight: 1.15,
                  color: C.ink,
                }}
              >
                {authorName}
              </Text>
              {authorLine && (
                <Text
                  style={{
                    marginTop: 4,
                    fontSize: 9.5,
                    color: C.muted,
                    lineHeight: 1.3,
                  }}
                >
                  {authorLine}
                </Text>
              )}
            </View>
          </View>

          {author?.bio && (
            <Text
              style={{
                marginTop: 18,
                fontSize: 11,
                lineHeight: 1.65,
                color: C.body,
                maxLines: 6,
                textOverflow: "ellipsis",
              }}
            >
              {author.bio}
            </Text>
          )}
          <Link
            src={profileUrl}
            style={{
              marginTop: 12,
              fontSize: 9.5,
              fontWeight: 600,
              color: C.amberText,
              textDecoration: "none",
            }}
          >
            {firstName
              ? `More from ${firstName} on ${siteName}  ›`
              : `More on ${siteName}  ›`}
          </Link>

          {/* The facts, on a two-column grid with hairlines between rows. */}
          <View
            style={{
              marginTop: 34,
              borderTopWidth: 0.75,
              borderColor: C.hairline,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                paddingVertical: 14,
                borderBottomWidth: 0.75,
                borderColor: C.hairline,
              }}
            >
              <View style={{ flex: 1, paddingRight: 16 }}>
                <Text style={styles.label}>This article</Text>
                <Text style={[styles.value, { fontWeight: 600 }]}>
                  {blog.title}
                </Text>
              </View>
              <View style={{ width: 150 }}>
                <Text style={styles.label}>Published</Text>
                <Text style={styles.value}>{published ?? "—"}</Text>
              </View>
            </View>
            <View
              style={{
                flexDirection: "row",
                paddingVertical: 14,
                borderBottomWidth: 0.75,
                borderColor: C.hairline,
              }}
            >
              <View style={{ flex: 1, paddingRight: 16 }}>
                <Text style={styles.label}>Read, vote and comment online</Text>
                <Link
                  src={url}
                  style={[
                    styles.value,
                    {
                      color: C.amberText,
                      textDecoration: "none",
                      fontSize: 8.5,
                      // A long slug broke mid-word with a stray hyphen; one
                      // line is enough to recognise it, and the link is whole.
                      maxLines: 1,
                      textOverflow: "ellipsis",
                    },
                  ]}
                >
                  {url}
                </Link>
              </View>
              <View style={{ width: 150 }}>
                <Text style={styles.label}>Saved</Text>
                <Text style={styles.value}>{saved}</Text>
              </View>
            </View>
            {blog.tags?.length > 0 && (
              <View
                style={{
                  paddingVertical: 14,
                  borderBottomWidth: 0.75,
                  borderColor: C.hairline,
                }}
              >
                <Text style={styles.label}>Filed under</Text>
                <Text style={[styles.value, { color: C.muted }]}>
                  {blog.tags.map((tag) => `#${tag}`).join("    ")}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* The closing band: the brand's one solid fill, with ink on it
            (9:1), the way the site's primary buttons carry it. */}
        <View
          style={{
            backgroundColor: C.amber,
            paddingHorizontal: MARGIN,
            paddingTop: 26,
            paddingBottom: 24,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Wordmark fonts={fonts} onAmber />
            <Link
              src={siteUrl}
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: C.night,
                textDecoration: "none",
                ...lift(10, "text"),
              }}
            >
              {host}
            </Link>
          </View>
          <Text
            style={{
              marginTop: 16,
              fontSize: 7,
              lineHeight: 1.5,
              color: C.night,
            }}
          >
            {`Practical writing about web development, AI and the tools developers use every day. © ${year} ${authorName}. Saved for personal reading; please link to the original when you share it.`}
          </Text>
        </View>
      </Page>
    </Document>
  );
};
