"use client";

import { focusRing } from "@/lib/focus-ring";
import { publicProfilePath } from "@/lib/blog-routes";
import { getBlogsByUserId } from "@/services/blog";
import type { IBlog } from "@/types";
import type { IUser } from "@/types/user.type";
import { formatBlogDate } from "@/utils";
import { cn } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

const SHOWN = 3;

/**
 * The writer's other recent articles, under their panel: the moment a reader
 * has just decided whether this writer is worth following is the moment
 * another of their pieces is most likely to be opened.
 *
 * Loaded in the browser so the article stays a static page; it sits far below
 * the fold, so nothing visible moves when it arrives. A writer with no other
 * articles gets no block at all rather than an empty heading.
 */
const MoreFromAuthor = ({
  author,
  currentId,
}: {
  author?: Partial<IUser>;
  currentId: string;
}) => {
  const authorId = author?._id;

  const { data } = useQuery({
    queryKey: ["MORE_FROM_AUTHOR", authorId],
    queryFn: async () => {
      const body = await getBlogsByUserId(authorId!, {
        limit: String(SHOWN + 1),
        page: "1",
      });
      return Array.isArray(body?.data) ? (body.data as IBlog[]) : [];
    },
    enabled: Boolean(authorId),
    staleTime: 5 * 60 * 1000,
  });

  const others = (data ?? [])
    // The writer's own session also gets their drafts back from this route.
    .filter(
      (blog) => blog._id !== currentId && blog.slug && blog.status !== "draft",
    )
    .slice(0, SHOWN);

  if (!author?.username || others.length === 0) return null;

  const firstName = author.fullName?.split(" ")[0] || author.username;

  return (
    <section aria-labelledby="more-from-author" className="mt-10 print:hidden">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="more-from-author" className="tth-label">
          More from {firstName}
        </h2>
        <Link
          href={publicProfilePath(author.username)}
          className={cn(
            "text-[13px] font-medium text-primary-accessible hover:underline",
            focusRing,
          )}
        >
          All articles
        </Link>
      </div>

      <ol className="mt-2 divide-y divide-default/60 border-y border-default/60">
        {others.map((blog) => {
          const date = formatBlogDate(blog.createdAt);
          return (
            <li key={blog._id}>
              <Link
                href={`/blogs/${encodeURIComponent(blog.slug)}`}
                className={cn(
                  "group flex items-center gap-4 py-3.5",
                  focusRing,
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-[family-name:var(--type-editorial)] text-[1.05rem] font-semibold leading-snug tracking-[-0.01em] group-hover:text-primary-accessible">
                    {blog.title}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-default-600">
                    {blog.category?.name && <span>{blog.category.name}</span>}
                    {blog.category?.name && date && (
                      <span aria-hidden className="text-default-300">
                        ·
                      </span>
                    )}
                    {date && <time dateTime={blog.createdAt}>{date}</time>}
                  </p>
                </div>
                {blog.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={blog.coverImage}
                    alt=""
                    loading="lazy"
                    className="hidden aspect-[4/3] w-24 shrink-0 rounded-md border border-default/60 object-cover sm:block"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default MoreFromAuthor;
