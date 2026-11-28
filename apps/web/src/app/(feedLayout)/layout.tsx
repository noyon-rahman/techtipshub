import {
  CategoriesButton,
  FeedButtonsForSmallDevice,
} from "@/components/modules/feed/feed-buttons";
import LeftSideBar from "@/components/modules/feed/left-sidebar";
import RailScrollReset from "@/components/modules/feed/rail-scroll-reset";
import RightSideBar from "@/components/modules/feed/right-sidebar";
import { Navbar } from "@/components/shared/navbar";

interface IProps {
  children: React.ReactNode;
}

/**
 * The feed shell.
 *
 * The rails sit against the viewport edges and the reading column takes the
 * space between them, so the wide screens read like the reference layout: the
 * index at the far left, the column in the middle, the rail at the far right.
 * The header above is full width for the same reason.
 */
const FeedLayout = ({ children }: IProps) => {
  return (
    <>
      <Navbar />
      <RailScrollReset />
      <div className="flex w-full items-stretch">
        {/* Left rail: persistent navigation, pinned to the viewport */}
        <LeftSideBar />

        {/* Main content: the reading column */}
        <main className="min-h-[calc(100dvh-var(--header-height))] min-w-0 flex-1 px-4 pb-6 sm:px-6 lg:px-8">
          <div
            className="mb-5 flex items-center gap-1 overflow-x-auto pt-4 lg:hidden [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            <FeedButtonsForSmallDevice />
            <CategoriesButton />
          </div>
          <div className="mx-auto w-full max-w-read">{children}</div>
        </main>

        {/* Right rail: categories + newsletter + site links */}
        <RightSideBar />
      </div>
    </>
  );
};

export default FeedLayout;
