"use client";

import { AdSlot } from "@/components/adsense";
import BlogCard from "@/components/blog-card";
import BlogCardSkeleton from "@/components/blog-card/skeleton";
import { ownProfilePath } from "@/lib/blog-routes";
import {
  readFeedPageAction,
  readFollowingPageAction,
} from "@/services/reader/feed-action";
import { IBlog, TFeedReason } from "@/types";
import { useUser } from "@/context/user.provider";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";
import { feedTabLabel, type TFeedTab } from "./feed-tabs";
import { useFeedTab } from "./feed-tab-provider";

interface IProps {
  /** The page as rendered on the server: the order every reader gets. */
  initialBlogs: IBlog[];
  /** Set by `/categories/<name>`: the filter is in the URL, not a query. */
  category?: string;
  /** Set by `/search`: the term is in the URL, not a query. */
  searchTerm?: string;
  /**
   * `newest` for the screens that mean it (search results, a category page).
   * Left off on the feed, where the tab decides.
   */
  sort?: "ranking" | "newest";
  /** The home feed: the three tabs, managed in the header. */
  tabbed?: boolean;
  /**
   * The list's own heading and description. `false` when the page supplies
   * them above the list, as the search screen does.
   */
  showHeader?: boolean;
}

/** Articles fetched per scroll, and per first page. */
const PAGE_SIZE = 10;

/**
 * The feed list.
 *
 * On the home page the tab lives in `FeedTabProvider`, above the header and
 * this list, so Recent, For you and Following change the list in place and the
 * URL never moves. The server render is Recent; the first switch to another tab
 * asks a server action for that list's first page. Paging stays inside the tab
 * it started in.
 *
 * Search and a category page are still server-rendered, newest first, and do
 * not carry the tab switch.
 */
const FeedBlogs = ({
  initialBlogs,
  category,
  searchTerm,
  sort,
  tabbed = false,
  showHeader = true,
}: IProps) => {
  const feedTabs = useFeedTab();
  const { user } = useUser();
  const tab: TFeedTab = tabbed ? (feedTabs?.tab ?? "recent") : "recent";

  const [blogs, setBlogs] = useState<IBlog[]>(initialBlogs);
  const [page, setPage] = useState(2);
  const [hasMore, setHasMore] = useState(initialBlogs.length === PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState<TFeedReason>("engagement");
  const [followingCount, setFollowingCount] = useState(0);
  const lastTab = useRef<TFeedTab | null>(null);
  const lastUser = useRef(user);
  const { ref, inView } = useInView();

  const filtered = Boolean(searchTerm || category);

  // The reason line names a topic only when it can read one off the page itself.
  const topTopic = (list: IBlog[]) => list[0]?.category?.name;

  const request = (nextPage: number) => ({
    page: nextPage,
    limit: PAGE_SIZE,
    category,
    searchTerm,
    sort: tabbed ? (tab === "recent" ? ("newest" as const) : undefined) : sort,
  });

  const loadFirstPage = async (nextTab: TFeedTab) => {
    setLoading(true);
    setBlogs([]);
    setHasMore(false);
    setReason("engagement");

    if (nextTab === "following" && !user) {
      setFollowingCount(0);
      setLoading(false);
      return;
    }

    try {
      if (nextTab === "following") {
        const answer = await readFollowingPageAction(1, PAGE_SIZE);

        setBlogs(answer.blogs);
        setFollowingCount(answer.following);
        setPage(2);
        setHasMore(answer.blogs.length === PAGE_SIZE);
      } else {
        const answer = await readFeedPageAction({
          page: 1,
          limit: PAGE_SIZE,
          category,
          searchTerm,
          sort: nextTab === "recent" ? "newest" : undefined,
        });

        if (!answer) {
          setHasMore(false);
          return;
        }

        setBlogs(answer.blogs as IBlog[]);
        setReason(answer.reason);
        setPage(2);
        setHasMore(answer.blogs.length === PAGE_SIZE);
      }
    } catch {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  /**
   * The first server page is Recent. A tab change asks for its own first page.
   * The session can settle after the first render, so a Following tab that was
   * waiting on it is retried once the reader arrives.
   */
  useEffect(() => {
    if (!tabbed) return;

    const tabChanged = lastTab.current !== tab;
    const userChanged = lastUser.current !== user;
    lastUser.current = user;

    if (!tabChanged && !(tab === "following" && userChanged)) return;

    if (lastTab.current === null && tab === "recent") {
      lastTab.current = tab;
      setHasMore(initialBlogs.length === PAGE_SIZE);
      return;
    }

    lastTab.current = tab;
    loadFirstPage(tab);
    // `loadFirstPage` reads the current props; a new tab is the one request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, tabbed, user]);

  const loadMoreBlogs = async () => {
    if (!hasMore || loading) return;

    try {
      if (tabbed && tab === "following") {
        const answer = await readFollowingPageAction(page, PAGE_SIZE);

        setBlogs((prevBlogs) => [...prevBlogs, ...answer.blogs]);
        setFollowingCount(answer.following);
        setPage((prevPage) => prevPage + 1);
        if (answer.blogs.length < PAGE_SIZE) setHasMore(false);
        return;
      }

      const answer = await readFeedPageAction(request(page));
      const newBlogs = (answer?.blogs as IBlog[] | undefined) ?? [];

      setBlogs((prevBlogs) => [...prevBlogs, ...newBlogs]);
      setPage((prevPage) => prevPage + 1);

      if (newBlogs.length < PAGE_SIZE) {
        setHasMore(false);
      }
    } catch {
      setHasMore(false);
    }
  };

  useEffect(() => {
    if (inView && hasMore && !loading) {
      loadMoreBlogs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, hasMore, loading]);

  const heading = tabbed
    ? feedTabLabel(tab)
    : searchTerm
      ? `Results for "${searchTerm}"`
      : category
        ? category.replace(/-/g, " ")
        : "All";

  const topic = topTopic(blogs);
  const because = tab === "for-you" && reason === "personalized" && topic;
  const signedOutFollowing = tabbed && tab === "following" && !user;
  const emptyFollowing =
    tabbed && tab === "following" && !!user && followingCount === 0;

  const description = tabbed ? (
    tab === "recent" ? (
      "Newest writing first, across every topic."
    ) : tab === "following" ? (
      "Newest first, from the writers you follow."
    ) : because ? (
      <>
        Because you follow{" "}
        <Link
          href={`${ownProfilePath}#topics`}
          className="font-medium text-foreground underline decoration-default-400 underline-offset-2 hover:decoration-foreground"
        >
          {topic}
        </Link>
        . The rest follows in the order every reader gets.
      </>
    ) : user ? (
      "Pick topics on your profile and they lead here. Until then, the order every reader gets."
    ) : (
      "What readers are reading and voting for, newest writing first."
    )
  ) : searchTerm ? (
    "Articles matching your search, newest first."
  ) : category ? (
    `${category.replace(/-/g, " ")} articles, newest first.`
  ) : (
    "What readers are reading and voting for, newest writing first."
  );

  return (
    <div className={tabbed ? "w-full lg:pt-5" : "w-full"}>
      <div
        id={tabbed ? "feed-list" : undefined}
        role={tabbed ? "tabpanel" : undefined}
        aria-label={tabbed ? heading : undefined}
        className="overflow-hidden rounded-[10px] border border-default/60 bg-content-1 dark:bg-background"
      >
        {showHeader && (
          <header className="border-b border-default/60 px-4 py-4 sm:px-5">
            <h1 className="font-display text-2xl font-semibold leading-[1.15] tracking-[-0.01em]">
              {heading}
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-default-600">
              {description}
            </p>
          </header>
        )}

        {loading ? (
          <div className="divide-y divide-default/60">
            <div className="px-4 py-5 sm:px-5 sm:py-6">
              <BlogCardSkeleton />
            </div>
            <div className="px-4 py-5 sm:px-5 sm:py-6">
              <BlogCardSkeleton />
            </div>
          </div>
        ) : signedOutFollowing ? (
          <div className="px-4 py-12 text-center sm:px-5">
            <p className="text-sm leading-relaxed text-default-600">
              Sign in to see the writers you follow and their newest articles.
            </p>
            <Link
              href="/login"
              className="mt-3 inline-flex min-h-9 items-center rounded-[6px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Sign in
            </Link>
          </div>
        ) : emptyFollowing ? (
          <div className="px-4 py-12 text-center sm:px-5">
            <p className="text-sm leading-relaxed text-default-600">
              You are not following anyone yet. Follow a writer from their
              profile and their new articles appear here.
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex min-h-9 items-center rounded-[6px] border border-default/60 px-4 text-sm font-medium text-foreground transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Browse the feed
            </Link>
          </div>
        ) : blogs.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm leading-relaxed text-default-600 sm:px-5">
            {filtered
              ? "No articles match this view yet."
              : "No articles here yet. They appear as they are published."}
          </p>
        ) : (
          <div className="divide-y divide-default/60">
            {blogs.map((blog, index) => (
              <Fragment key={blog?._id}>
                <div className="px-4 py-5 sm:px-5 sm:py-6">
                  <BlogCard {...blog} />
                </div>
                {/* One unit per four cards, after the fourth card. The leading
                    `blogs.length > 4` check keeps a short feed ad free. */}
                {blogs.length > 4 && (index + 1) % 4 === 0 && (
                  <div className="px-4 pb-5 sm:px-5">
                    <AdSlot
                      placement="feed-inline"
                      className="mt-0 rounded-[10px] border border-default/60 bg-default-50/30 px-3 pb-3"
                    />
                  </div>
                )}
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
          {hasMore
            ? !loading && (
                <div className="space-y-6">
                  <BlogCardSkeleton />
                  <BlogCardSkeleton />
                </div>
              )
            : blogs.length > 0 &&
              !signedOutFollowing &&
              !emptyFollowing &&
              (filtered
                ? "You've reached the end of these results."
                : "You've reached the end of the list.")}
        </div>
      </div>
    </div>
  );
};

export default FeedBlogs;
