/**
 * One-off backfill: generate a plain-text `description` for every blog that
 * does not already have one, derived from the first 160 characters of the
 * article body after stripping HTML tags.
 *
 * Safe to re-run: skips rows that already have a description.
 *
 * Run with: npx tsx scripts/backfill-descriptions.ts
 */
import mongoose from "mongoose";
import connectToDatabase from "../src/db";
import Blog from "../src/modules/blog/blog.model";

/** Strip HTML tags and collapse whitespace to get readable plain text. */
const extractPlainText = (html: string): string =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const toDescription = (content: string): string => {
  const text = extractPlainText(content);
  if (text.length <= 160) return text;
  // Trim at the last word boundary inside the limit.
  const cut = text.slice(0, 160);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
};

const run = async () => {
  await connectToDatabase();

  const blogs = await Blog.find({ description: { $exists: false } })
    .select("_id content")
    .setOptions({ bypassMiddleware: true, includeDrafts: true });

  let updated = 0;

  for (const blog of blogs) {
    const description = toDescription(blog.content ?? "");
    if (!description) continue;
    await Blog.collection.updateOne(
      { _id: blog._id },
      { $set: { description } },
    );
    updated += 1;
  }

  console.log(`blogs backfilled: ${updated}/${blogs.length}`);

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
