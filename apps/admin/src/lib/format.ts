/** Figures and dates, formatted in one place so two screens cannot disagree. */

export const formatNumber = (value: number | undefined | null) =>
  typeof value === "number" ? value.toLocaleString() : "0";

export const formatDate = (value: string | undefined | null) => {
  if (!value) return "Unknown";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/** A short "12 Mar" form for dense tables, where the year is rarely the point. */
export const formatShortDate = (value: string | undefined | null) => {
  if (!value) return "Unknown";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

export const pluralize = (count: number, singular: string, plural: string) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`;
