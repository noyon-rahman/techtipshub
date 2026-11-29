import BlogCardSkeleton from "@/components/blog-card/skeleton";
import { Skeleton } from "@heroui/skeleton";

/**
 * The feed's loading state: the column's frame and heading first, then the
 * rows at the height the cards land at. The desktop feed switch is left out
 * because it depends on the session, which this fallback does not read.
 */
const FeedSkeleton = () => (
  <div
    className="w-full lg:pt-5"
    aria-busy="true"
    aria-label="Loading articles"
  >
    <div className="overflow-hidden rounded-[10px] border border-default/60 bg-content-1 dark:bg-background">
      <div className="border-b border-default/60 px-4 py-4 sm:px-5">
        <Skeleton className="h-7 w-32 rounded" />
        <Skeleton className="mt-2 h-4 w-64 rounded" />
      </div>

      <div className="divide-y divide-default/60">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="px-4 py-5 sm:px-5 sm:py-6">
            <BlogCardSkeleton />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default FeedSkeleton;
