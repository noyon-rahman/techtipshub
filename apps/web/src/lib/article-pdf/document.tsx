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

const longDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

/** The logo tile from `public/brand`, drawn as vectors so it stays sharp. */
const BrandMark = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 128 128">
    <Rect width="128" height="128" rx="28" fill={C.amber} />
    <Path d="M28 32H88L100 44V50H73V96H67L55 84V50H28V32Z" fill="#141315" />
    <Rect x="82" y="78" width="18" height="18" rx="3" fill="#141315" />
  </Svg>
);

const makeStyles = (fonts: TPdfFonts) =>
  StyleSheet.create({
    page: {
      paddingTop: 56,
      paddingBottom: 64,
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
      flexDirection: "row",
      justifyContent: "space-between",
      fontSize: 7.5,
      color: C.faint,
    },
    footer: {
      // Placed from the top: a fixed View anchored with `bottom` was laid out
      // off the page. A4 is 841.89pt tall.
      position: "absolute",
      top: 792,
      left: 62,
      right: 62,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 0.75,
      borderColor: C.hairline,
      paddingTop: 8,
      fontSize: 7.5,
      color: C.faint,
    },
    masthead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingBottom: 12,
      marginBottom: 26,
      borderBottomWidth: 0.75,
      borderColor: C.hairline,
    },
    brand: { flexDirection: "row", alignItems: "center" },
    brandName: {
      marginLeft: 7,
      fontFamily: fonts.display,
      fontWeight: 600,
      fontSize: 11,
      color: C.ink,
    },
    category: {
      fontSize: 8.5,
      fontWeight: 600,
      color: C.amberText,
      marginBottom: 6,
    },
    title: {
      fontFamily: fonts.display,
      fontWeight: 600,
      fontSize: 25,
      lineHeight: 1.15,
      letterSpacing: -0.4,
      color: C.ink,
    },
    description: {
      marginTop: 9,
      fontSize: 11,
      lineHeight: 1.5,
      color: C.muted,
    },
    byline: {
      marginTop: 16,
      paddingVertical: 10,
      borderTopWidth: 0.75,
      borderBottomWidth: 0.75,
      borderColor: C.hairline,
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: { width: 26, height: 26, borderRadius: 13, marginRight: 9 },
    authorName: {
      fontSize: 9.5,
      fontWeight: 600,
      color: C.ink,
      lineHeight: 1.3,
    },
    meta: { fontSize: 8, color: C.muted, lineHeight: 1.3 },
    cover: {
      marginTop: 18,
      width: "100%",
      maxHeight: 280,
      objectFit: "cover",
      borderRadius: 8,
    },
    body: { marginTop: 20 },
    tags: { flexDirection: "row", flexWrap: "wrap", marginTop: 18 },
    tag: {
      fontSize: 7.5,
      color: C.muted,
      borderWidth: 0.75,
      borderColor: C.hairline,
      borderRadius: 3,
      lineHeight: 1,
      paddingTop: 3.5,
      paddingBottom: 3,
      paddingHorizontal: 6,
      marginRight: 5,
      marginBottom: 5,
    },
    closing: {
      marginTop: 22,
      padding: 14,
      backgroundColor: C.panel,
      borderRadius: 8,
      flexDirection: "row",
      alignItems: "center",
    },
    closingText: { flex: 1, marginLeft: 12 },
  });

/**
 * The article as a document someone keeps: a masthead and title block on the
 * first page, a running head and page numbers after it, the body set in the
 * site's faces, and a closing panel that says where the original lives.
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
  const published = longDate(blog.publishedAt ?? blog.createdAt);
  const cover = blog.coverImage ? images.get(blog.coverImage) : undefined;
  const avatar = author?.profilePicture
    ? images.get(author.profilePicture)
    : undefined;
  const host = siteUrl.replace(/^https?:\/\//, "");
  const meta = [published, minutes ? `${minutes} min read` : null]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <Document
      title={blog.title}
      author={author?.fullName || author?.username || siteName}
      subject={blog.description || `An article on ${siteName}`}
      keywords={blog.tags?.join(", ")}
      creator={siteName}
      producer={siteName}
      language="en"
    >
      <Page size="A4" style={styles.page}>
        {/* The repeating parts go first: placed after a long body they never
            reached the pages. The footer is drawn through `render` as a whole,
            like the running head: a plain Text beside a `render` Text in a
            fixed View was dropped. */}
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
                <Text>
                  {`${author?.fullName ? `${author.fullName}  ·  ` : ""}${host}`}
                </Text>
                <Text>{`${pageNumber} / ${totalPages}`}</Text>
              </>
            );
          }}
        />
        <View
          fixed
          style={styles.runningHead}
          render={({ pageNumber }) =>
            pageNumber > 1 ? (
              <>
                <Text style={{ maxWidth: "75%" }}>{blog.title}</Text>
                <Text>{siteName}</Text>
              </>
            ) : null
          }
        />

        <View style={styles.masthead}>
          <View style={styles.brand}>
            <BrandMark size={18} />
            <Text style={styles.brandName}>{siteName}</Text>
          </View>
          <Link
            src={siteUrl}
            style={{ fontSize: 8, color: C.muted, textDecoration: "none" }}
          >
            {host}
          </Link>
        </View>

        {blog.category?.name && (
          <Text style={styles.category}>{blog.category.name}</Text>
        )}
        <Text style={styles.title}>{blog.title}</Text>
        {blog.description && (
          <Text style={styles.description}>{blog.description}</Text>
        )}

        <View style={styles.byline} wrap={false}>
          {avatar && <Image src={avatar} style={styles.avatar} />}
          <View>
            <Text style={styles.authorName}>
              {author?.fullName || author?.username || "A member"}
              {author?.username && (
                <Text style={{ fontWeight: 400, color: C.muted }}>
                  {"  "}@{author.username}
                </Text>
              )}
            </Text>
            {meta && <Text style={styles.meta}>{meta}</Text>}
          </View>
        </View>

        {cover && <Image src={cover} style={styles.cover} />}

        <View style={styles.body}>
          {renderArticleHtml(content, { fonts, images, baseUrl: url })}
        </View>

        {blog.tags?.length > 0 && (
          <View style={styles.tags} wrap={false}>
            {blog.tags.map((tag) => (
              <Text key={tag} style={styles.tag}>
                #{tag}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.closing} wrap={false}>
          <BrandMark size={26} />
          <View style={styles.closingText}>
            <Text style={{ fontSize: 9, fontWeight: 600, color: C.ink }}>
              Read it online, vote and join the discussion
            </Text>
            <Link
              src={url}
              style={{ fontSize: 8, color: C.amberText, marginTop: 2 }}
            >
              {url}
            </Link>
            <Text style={{ fontSize: 7.5, color: C.faint, marginTop: 3 }}>
              {[
                published && `Published ${published}`,
                `saved ${longDate(new Date().toISOString())}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
};
