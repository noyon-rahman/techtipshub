import { Skeleton } from "@heroui/skeleton";

/**
 * The feed row at the shape the real card lands at: byline first, then the
 * title and excerpt beside the cover, then the counters. The fallback is the
 * same height as the card, so the page does not jump when it arrives.
 */
const BlogCardSkeleton = () => {
  return (
    <div className="w-full" aria-hidden>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-3.5 w-20 rounded" />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1 space-y-2.5">
              <Skeleton className="h-6 w-full rounded" />
              <Skeleton className="h-6 w-4/5 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-2/3 rounded" />
            </div>
            <Skeleton className="aspect-[16/10] w-full shrink-0 rounded-[10px] sm:w-40" />
          </div>

          <div className="flex items-center gap-3">
            <Skeleton className="h-3.5 w-10 rounded" />
            <Skeleton className="h-3.5 w-10 rounded" />
            <Skeleton className="h-3.5 w-10 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogCardSkeleton;
