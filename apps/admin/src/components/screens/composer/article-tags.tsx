import { siteUrl } from "@/lib/blog-routes";

/**
 * The tags under an article.
 *
 * Shared by the editor's preview and the published page, so both render the
 * same label, chip and destination. The panel is a different origin from the
 * site, so the link is a plain anchor to the live search.
 */
export const ArticleTags = ({ tags }: { tags?: string[] }) => {
  if (!tags || tags.length === 0) return null;

  return (
    <nav
      aria-label="Tags"
      className="mt-10 flex flex-wrap items-center gap-x-2 gap-y-2 print:hidden"
    >
      <span className="tth-label-sm">Tagged</span>
      {tags.map((tag) => (
        <a
          key={tag}
          href={`${siteUrl}/search?q=${encodeURIComponent(tag)}`}
          target="_blank"
          rel="noreferrer"
          className="relative inline-flex max-w-full cursor-pointer items-center truncate rounded-full border border-default/60 px-2.5 py-0.5 text-xs text-default-700 transition-colors before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:border-default-300 hover:bg-default-100 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          #{tag}
        </a>
      ))}
    </nav>
  );
};

export default ArticleTags;
