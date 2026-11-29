import type { Font as TFont } from "@react-pdf/renderer";

/**
 * Fonts and pictures for the PDF, fetched in the reader's browser only when
 * they ask for a download.
 *
 * Fontsource's CDN serves TTF, which is what react-pdf embeds (it cannot read
 * the WOFF2 files the site itself uses).
 */
const FONT_CDN = "https://cdn.jsdelivr.net/fontsource/fonts";
const font = (path: string) => `${FONT_CDN}/${path}.ttf`;

let registered = false;

export const registerPdfFonts = (Font: typeof TFont) => {
  if (registered) return;
  registered = true;

  Font.register({
    family: "Inter",
    fonts: [
      { src: font("inter@latest/latin-400-normal"), fontWeight: 400 },
      {
        src: font("inter@latest/latin-400-italic"),
        fontWeight: 400,
        fontStyle: "italic",
      },
      { src: font("inter@latest/latin-600-normal"), fontWeight: 600 },
      {
        src: font("inter@latest/latin-600-italic"),
        fontWeight: 600,
        fontStyle: "italic",
      },
      { src: font("inter@latest/latin-700-normal"), fontWeight: 700 },
    ],
  });

  // Headings are always semibold; the italic entry only keeps an <em> inside
  // a heading from failing to resolve.
  Font.register({
    family: "Fraunces",
    fonts: [
      { src: font("fraunces@latest/latin-600-normal"), fontWeight: 600 },
      {
        src: font("fraunces@latest/latin-600-italic"),
        fontWeight: 600,
        fontStyle: "italic",
      },
      // The wordmark on the cover and back page, as in `public/brand`.
      { src: font("fraunces@latest/latin-700-normal"), fontWeight: 700 },
    ],
  });

  // Fira Mono rather than the site's Fira Code: Code's ligatures turn `=>`
  // into an arrow, and a PDF's text is copied as well as read.
  const fira = font("fira-mono@latest/latin-400-normal");
  const firaBold = font("fira-mono@latest/latin-500-normal");
  Font.register({
    family: "Fira Mono",
    fonts: [
      { src: fira, fontWeight: 400 },
      { src: fira, fontWeight: 400, fontStyle: "italic" },
      { src: firaBold, fontWeight: 600 },
      { src: firaBold, fontWeight: 600, fontStyle: "italic" },
    ],
  });

  // Bangla. Chosen by rendering conjuncts (স্ত, ন্ট, ষ্ট্র, ক্ষ) through
  // react-pdf's own shaper: Noto Sans Bengali comes out broken there, and Tiro
  // Bangla never finishes; Hind Siliguri and Noto Serif Bengali shape
  // correctly. Neither has an italic, so the upright face stands in.
  const bnText = font("hind-siliguri@latest/bengali-400-normal");
  const bnTextBold = font("hind-siliguri@latest/bengali-600-normal");
  const bnTextHeavy = font("hind-siliguri@latest/bengali-700-normal");
  Font.register({
    family: "Hind Siliguri",
    fonts: [
      { src: bnText, fontWeight: 400 },
      { src: bnText, fontWeight: 400, fontStyle: "italic" },
      { src: bnTextBold, fontWeight: 600 },
      { src: bnTextBold, fontWeight: 600, fontStyle: "italic" },
      { src: bnTextHeavy, fontWeight: 700 },
      { src: bnTextHeavy, fontWeight: 700, fontStyle: "italic" },
    ],
  });

  const bnDisplay = font("noto-serif-bengali@latest/bengali-600-normal");
  Font.register({
    family: "Noto Serif Bengali",
    fonts: [
      { src: bnDisplay, fontWeight: 600 },
      { src: bnDisplay, fontWeight: 600, fontStyle: "italic" },
    ],
  });

  registerPdfBasics(Font);
};

let basics = false;

/** What both the web-font and the built-in-font documents need. */
export const registerPdfBasics = (Font: typeof TFont) => {
  if (basics) return;
  basics = true;

  // Emoji are drawn as images; a PDF font has no colour glyphs for them.
  Font.registerEmojiSource({
    format: "png",
    url: "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/72x72/",
  });

  // Splitting words with hyphens reads as a typesetting accident in short
  // technical lines, and it breaks identifiers like `useEffect` apart.
  Font.registerHyphenationCallback((word) => [word]);
};

const IMAGE_MAX_WIDTH = 1400;
const IMAGE_TIMEOUT_MS = 12_000;

/**
 * One picture as a JPEG data URL, or `null` when it cannot be read.
 *
 * Every picture goes through a canvas: react-pdf only embeds PNG and JPEG, and
 * articles carry WebP, AVIF and SVG too. White goes under it first so a
 * transparent PNG does not turn black as a JPEG.
 */
const toJpeg = (src: string): Promise<string | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const timer = window.setTimeout(() => resolve(null), IMAGE_TIMEOUT_MS);
    const done = (value: string | null) => {
      window.clearTimeout(timer);
      resolve(value);
    };

    img.onload = () => {
      try {
        const scale = Math.min(1, IMAGE_MAX_WIDTH / (img.naturalWidth || 1));
        const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const height = Math.max(
          1,
          Math.round((img.naturalHeight || 1) * scale),
        );
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) return done(null);
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(img, 0, 0, width, height);
        done(canvas.toDataURL("image/jpeg", 0.86));
      } catch {
        // A host without CORS headers taints the canvas; leave it out.
        done(null);
      }
    };
    img.onerror = () => done(null);
    img.src = src;
  });

/** Every picture the article needs, read in parallel. Failures are left out. */
export const loadPdfImages = async (sources: string[]) => {
  const unique = Array.from(new Set(sources.filter(Boolean)));
  const entries = await Promise.all(
    unique.map(async (src) => [src, await toJpeg(src)] as const),
  );
  return new Map(
    entries.filter((entry): entry is readonly [string, string] =>
      Boolean(entry[1]),
    ),
  );
};
