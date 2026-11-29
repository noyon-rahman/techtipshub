"use client";

import ArticlePdfButton from "@/components/modules/blog/article-pdf-button";
import BlogShare from "@/components/modules/blog/blog-share";
import BookmarkButton from "@/components/ui/bookmark-button";
import UpVoteButton from "@/components/ui/upvote-button";
import type { IVoteCounts } from "@/hooks/blog.hook";
import { focusRing } from "@/lib/focus-ring";
import type { IBlog } from "@/types";
import { cn, Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import { useEffect, useState } from "react";
import { BiUpvote } from "react-icons/bi";
import { LuChevronDown, LuMessageCircle } from "react-icons/lu";
import {
  MIN_OUTLINE,
  OutlineList,
  useActiveHeading,
  useOutline,
} from "./article-outline";

const jumpToComments = () => {
  document
    .getElementById("comments")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(
    () =>
      document.getElementById("comment-field")?.focus({ preventScroll: true }),
    450,
  );
};

/**
 * Show the bar once the byline has scrolled under the header, and put it away
 * where the end matter carries the same controls in full.
 */
const useBarVisible = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const start = document.getElementById("article-start");
        const end = document
          .getElementById("article-end-matter")
          ?.closest("section");
        const pastHeader = start
          ? start.getBoundingClientRect().bottom < 64
          : false;
        const beforeEnd = end
          ? end.getBoundingClientRect().top > window.innerHeight
          : true;
        setVisible(pastHeader && beforeEnd);
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return visible;
};

/**
 * Where the reader is: the current section, which opens the full contents.
 * An article without real sections shows its title instead.
 */
const SectionSwitch = ({ title }: { title: string }) => {
  const outline = useOutline();
  const active = useActiveHeading();
  const [open, setOpen] = useState(false);

  if (outline.length < MIN_OUTLINE) {
    return (
      <p className="min-w-0 truncate text-sm font-medium text-foreground">
        {title}
      </p>
    );
  }

  const current =
    outline.find((heading) => heading.id === active)?.text ?? "Introduction";

  return (
    <Popover
      placement="bottom-start"
      isOpen={open}
      onOpenChange={setOpen}
      offset={10}
    >
      <PopoverTrigger>
        <button
          type="button"
          aria-label={`Contents. Now reading: ${current}`}
          className={cn(
            "-ml-2 flex h-9 min-w-0 max-w-full items-center gap-1.5 rounded-md px-2 text-left transition-colors hover:bg-default-100",
            focusRing,
          )}
        >
          <span className="min-w-0 truncate text-sm font-medium text-foreground">
            {current}
          </span>
          <LuChevronDown
            aria-hidden
            className={cn(
              "size-4 shrink-0 text-default-600 transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[calc(100vw-2rem)] items-stretch rounded-[10px] border border-default/60 p-3">
        <p className="tth-label mb-2">On this page</p>
        <div className="max-h-[60vh] overflow-y-auto border-l border-default/60">
          <OutlineList onNavigate={() => setOpen(false)} />
        </div>
      </PopoverContent>
    </Popover>
  );
};

/**
 * One slim strip under the site header while the reader is in the body: where
 * they are on the left, the few things they may want mid-article on the right.
 * It lines up with the article column, so it reads as part of the page rather
 * than chrome floating in the margins.
 */
const ArticleReadingBar = ({ blog }: { blog: IBlog }) => {
  const { _id, slug, title, upVotes, downVotes, totalComments } = blog;
  const visible = useBarVisible();
  const counts: IVoteCounts = {
    upVotes: upVotes ?? 0,
    downVotes: downVotes ?? 0,
    myVote: null,
  };
  const comments = totalComments ?? 0;

  return (
    <div
      role="region"
      aria-label="Reading bar"
      inert={!visible}
      className={cn(
        "fixed inset-x-0 top-16 z-40 border-b border-default/60 bg-content-1 transition-[transform,opacity] duration-200 dark:bg-background print:hidden",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-2 opacity-0",
      )}
    >
      <div className="mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-12 max-w-read items-center gap-3">
          <div className="min-w-0 flex-1">
            <SectionSwitch title={title} />
          </div>

          <div className="-mr-2 flex shrink-0 items-center">
            <UpVoteButton
              blogId={_id}
              slug={slug}
              counts={counts}
              className="!h-9 !rounded-md"
            >
              <BiUpvote aria-hidden className="text-lg" />
            </UpVoteButton>
            <button
              type="button"
              onClick={jumpToComments}
              aria-label={`Comments, ${comments}`}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-default-600 transition-colors hover:bg-default-100 hover:text-foreground",
                focusRing,
              )}
            >
              <LuMessageCircle aria-hidden className="size-[1.05rem]" />
              <span className="text-xs font-medium tabular-nums">
                {comments.toLocaleString()}
              </span>
            </button>
            <span
              aria-hidden
              className="mx-1 hidden h-5 w-px bg-default-200 sm:block"
            />
            <BookmarkButton
              blogId={_id}
              slug={slug}
              isIconOnly
              size="sm"
              radius="sm"
              variant="light"
              className="!size-9 !min-w-9 !px-0"
            />
            <BlogShare
              path={`/blogs/${slug}`}
              title={title}
              iconOnly
              placement="bottom-end"
              triggerClassName="!size-9 !min-w-9 text-default-600"
            />
            <ArticlePdfButton
              blog={blog}
              iconOnly
              className="hidden !size-9 !min-w-9 sm:inline-flex"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleReadingBar;
