"use client";

import BlogCard from "@/components/blog-card";
import BlogCardSkeleton from "@/components/blog-card/skeleton";
import { getMyBookmarks } from "@/services/bookmark";
import type { IBlog } from "@/types";
import { Fragment, useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";
import Link from "next/link";

interface IProps {
  initialBlogs: IBlog[];
  total: number;
}

const PAGE_SIZE = 20;

const BookmarksList = ({ initialBlogs, total }: IProps) => {
  const [blogs, setBlogs] = useState<IBlog[]>(initialBlogs);
  const [page, setPage] = useState(2);
  const [hasMore, setHasMore] = useState(initialBlogs.length === PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const initialized = useRef(false);
  const { ref, inView } = useInView();

  // Sync if the server gave a different initial list (e.g. after a bookmark toggle)
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    setBlogs(initialBlogs);
    setPage(2);
    setHasMore(initialBlogs.length === PAGE_SIZE);
  }, [initialBlogs]);

  const loadMore = async () => {
    if (!hasMore || loading) return;
    setLoading(true);

    try {
      const data = await getMyBookmarks({
        limit: String(PAGE_SIZE),
        page: String(page),
      });

      const next: IBlog[] = Array.isArray(data?.data)
        ? (data.data as Array<{ post: IBlog }>)
            .map((item) => item.post)
            .filter(Boolean)
        : [];

      setBlogs((prev) => [...prev, ...next]);
      setPage((p) => p + 1);
      if (next.length < PAGE_SIZE) setHasMore(false);
    } catch {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (inView && hasMore && !loading) loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, hasMore, loading]);

  return (
    <div className="mx-auto w-full max-w-2xl pt-5">
      <div className="overflow-hidden rounded-[10px] border border-default/60 bg-content-1 dark:bg-background">
        <header className="border-b border-default/60 px-4 py-4 sm:px-5">
          <h1 className="font-display text-2xl font-semibold leading-[1.15] tracking-[-0.01em]">
            Bookmarks
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-default-600">
            {total === 0
              ? "Articles you save appear here."
              : total === 1
                ? "One article saved."
                : `${total} articles saved.`}
          </p>
        </header>

        {blogs.length === 0 ? (
          <div className="px-4 py-12 text-center sm:px-5">
            <p className="text-sm leading-relaxed text-default-600">
              Nothing saved yet. Press the bookmark icon on any article to save
              it here.
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex min-h-9 items-center rounded-[6px] border border-default/60 px-4 text-sm font-medium text-foreground transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Browse the feed
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-default/60">
            {blogs.map((blog) => (
              <Fragment key={blog?._id}>
                <div className="px-4 py-5 sm:px-5 sm:py-6">
                  <BlogCard {...blog} />
                </div>
              </Fragment>
            ))}
          </div>
        )}

        <div
          className={`px-4 py-6 text-center text-sm text-default-600 sm:px-5 ${
            blogs.length > 0 ? "border-t border-default/60" : ""
          }`}
          ref={ref}
        >
          {hasMore && !loading ? (
            <div className="space-y-6">
              <BlogCardSkeleton />
              <BlogCardSkeleton />
            </div>
          ) : (
            blogs.length > 0 && "You've reached the end of your bookmarks."
          )}
        </div>
      </div>
    </div>
  );
};

export default BookmarksList;
