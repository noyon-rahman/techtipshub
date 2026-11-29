import {
  CategoriesButton,
  FeedButtonsForSmallDevice,
} from "@/components/modules/feed/feed-buttons";

/**
 * The feed section inside the main shell.
 *
 * The main layout owns the header, the rails and the tab state. This nested
 * layout only supplies the feed's reading width and the phone row, so the home
 * feed, search and the category views keep the same frame they had before the
 * separate `(feedLayout)` folder was removed.
 */
const FeedSectionLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div className="mx-auto w-full max-w-read px-4 pb-6 sm:px-6 lg:px-8">
    <div
      className="mb-5 flex items-center gap-1 overflow-x-auto pt-4 lg:hidden [&::-webkit-scrollbar]:hidden"
      style={{ scrollbarWidth: "none" }}
    >
      <FeedButtonsForSmallDevice />
      <CategoriesButton />
    </div>
    {children}
  </div>
);

export default FeedSectionLayout;
