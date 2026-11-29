"use client";

import { Skeleton } from "@heroui/skeleton";

const GUTTERS = "px-4 sm:px-6 lg:px-8";

/**
 * Loading state for the article editor.
 *
 * Mirrors the structure of EditorShell + WritingPane + PublishingDetails so
 * there is no layout jump when the page hydrates.
 */
const EditBlogLoading = () => (
  <div aria-busy="true" aria-live="polite">
    {/* Page bar — same height and structure as EditorShell's PageBar */}
    <div className="sticky top-[var(--header-height)] z-30 border-b border-default-200 bg-background">
      <div
        className={`mx-auto flex w-full max-w-page items-center gap-4 py-3 ${GUTTERS}`}
      >
        <Skeleton className="h-6 w-24 rounded-lg" />
        <div className="ml-2 hidden gap-3 sm:flex">
          <Skeleton className="h-3.5 w-44 rounded" />
          <Skeleton className="h-3.5 w-24 rounded" />
        </div>
        <div className="ml-auto flex gap-2">
          <Skeleton className="h-8 w-20 rounded-lg" />
          <Skeleton className="h-8 w-14 rounded-lg" />
        </div>
      </div>
    </div>

    {/* Content — same grid as EditorShell */}
    <div className={`mx-auto w-full max-w-page pb-24 pt-6 ${GUTTERS}`}>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)] lg:items-start lg:gap-12 xl:gap-16">

        {/* Writing pane */}
        <div className="w-full max-w-read">
          {/* Cover strip */}
          <Skeleton className="aspect-[16/9] w-full rounded-xl sm:aspect-[2/1]" />

          {/* Title — large display text, often 2 lines */}
          <div className="mt-6 space-y-3">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-4/5 rounded-lg" />
          </div>

          {/* Title hint / char counter row */}
          <div className="mt-2 flex justify-between">
            <Skeleton className="h-3.5 w-56 rounded" />
            <Skeleton className="h-3.5 w-12 rounded" />
          </div>

          {/* Description field */}
          <div className="mt-4">
            <Skeleton className="h-5 w-2/3 rounded-md" />
          </div>

          {/* Toolbar bar */}
          <div className="mt-5 border-y border-default-200 py-1">
            <Skeleton className="h-7 w-full rounded" />
          </div>

          {/* Body lines */}
          <div className="mt-4 space-y-3">
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-11/12 rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-10/12 rounded" />
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-5/6 rounded" />
          </div>
        </div>

        {/* Sidebar — hidden below lg, same as the real rail */}
        <div className="hidden self-start lg:block">
          <div className="rounded-[12px] border border-default-200 bg-white px-5 py-5 dark:bg-content-1">
            {/* "Publishing details" heading */}
            <Skeleton className="h-4 w-32 rounded-md" />

            {/* Category */}
            <div className="mt-5 border-t border-default-200 pt-5">
              <Skeleton className="mb-2.5 h-3.5 w-16 rounded" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>

            {/* Tags */}
            <div className="mt-5 border-t border-default-200 pt-5">
              <Skeleton className="mb-2.5 h-3.5 w-8 rounded" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>

            {/* Who can read it — two option tiles */}
            <div className="mt-5 border-t border-default-200 pt-5">
              <Skeleton className="mb-2.5 h-3.5 w-24 rounded" />
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-[6px]" />
                <Skeleton className="h-16 w-full rounded-[6px]" />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
);

export default EditBlogLoading;
