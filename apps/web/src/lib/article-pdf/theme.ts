/**
 * The PDF's type and colour, taken from DESIGN.md so a downloaded article
 * reads as the same publication as the page: Fraunces for headings, Inter for
 * text, Fira Code for code, warm neutrals and one amber.
 */
export const PDF_COLORS = {
  ink: "#1E1B17",
  body: "#2B2722",
  muted: "#6B635A",
  faint: "#9A9187",
  hairline: "#E7E1D8",
  panel: "#FAF7F2",
  amber: "#F2A93B",
  /** Amber for words and thin lines on paper (4.9:1). */
  amberText: "#9C600C",
} as const;

/**
 * Each style names a Latin face first and Noto Sans Bengali after it: a
 * Bangla word has no glyphs in the first, so react-pdf draws it in the second.
 */
export const PDF_FONTS = {
  text: ["Inter", "Noto Sans Bengali"],
  display: ["Fraunces", "Noto Sans Bengali"],
  mono: ["Fira Mono", "Noto Sans Bengali"],
};

/** Built-in PDF faces, for when the web fonts cannot be fetched. */
export const PDF_FALLBACK_FONTS = {
  text: "Helvetica",
  display: "Times-Roman",
  mono: "Courier",
};

export type TPdfFonts = {
  text: string | string[];
  display: string | string[];
  mono: string | string[];
};
