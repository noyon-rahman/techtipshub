import { Skeleton } from "@heroui/skeleton";

/**
 * Loading state for /profile/blogs.
 *
 * Mirrors ManageBlogs (header + toolbar + card list) so the content area does
 * not jump when the server component resolves. Only the main area is covered —
 * the layout's header, sidebar, and nav are outside the Suspense boundary.
 */
const ManageBlogsLoading = () => (
  <div aria-busy="true" aria-live="polite">
    {/* Page header — h1 + description line + "New blog" button */}
    <header className="flex flex-col gap-4 border-b border-default-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-2">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded" />
      </div>
      <Skeleton className="h-9 w-24 shrink-0 self-start rounded-md sm:self-auto" />
    </header>

    <div className="pt-5">
      {/* Toolbar — collapsed by default: just the toggle button */}
      <div className="mb-4">
        <Skeleton className="h-6 w-36 rounded-md" />
      </div>

      {/* Count row */}
      <div className="flex items-baseline border-b border-default-200 pb-2">
        <Skeleton className="h-4 w-24 rounded" />
      </div>

      {/* Blog card skeletons */}
      {Array.from({ length: 4 }).map((_, index) => (
        <article
          key={index}
          className="flex gap-4 border-b border-default-200 py-5"
        >
          {/* Cover thumbnail — hidden below sm */}
          <Skeleton className="hidden aspect-[16/10] w-28 shrink-0 rounded-[10px] sm:block" />

          {/* Card body */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Category · date */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-16 rounded" />
              <Skeleton className="h-3.5 w-24 rounded" />
            </div>

            {/* Title */}
            <Skeleton className="h-5 w-4/5 rounded-md" />

            {/* Excerpt */}
            <Skeleton className="h-4 w-full rounded" />

            {/* Stats row + action buttons */}
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center gap-4">
                <Skeleton className="h-3.5 w-16 rounded" />
                <Skeleton className="h-3.5 w-20 rounded" />
                <Skeleton className="h-3.5 w-16 rounded" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="h-7 w-14 rounded-md" />
                <Skeleton className="h-7 w-12 rounded-md" />
                <Skeleton className="h-7 w-7 rounded-md" />
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  </div>
);

export default ManageBlogsLoading;
