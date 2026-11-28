import { Navbar } from "@/components/shared/navbar";
import MainShell from "@/components/shared/main-shell";
import { FeedTabProvider } from "@/components/modules/feed/feed-tab-provider";
import LeftSideBar from "@/components/modules/feed/left-sidebar";
import RailScrollReset from "@/components/modules/feed/rail-scroll-reset";
import RightSideBar from "@/components/modules/feed/right-sidebar";

/**
 * The main site shell.
 *
 * Articles, member profiles and the feed read inside the same two rails. The
 * follower lists and the unsubscribe page render bare inside this layout. The
 * account pages, the editor, the publication pages, the auth screens and the
 * legal documents have their own layouts, so this layout carries no footer.
 *
 * The feed tab state lives here, above the header, because the header switch
 * and the feed list below it must agree. On the other pages the provider is
 * simply unused.
 *
 * The layout adds no session read of its own: the rails take the session from
 * the browser after hydration, which keeps every page under this layout
 * prerenderable.
 */
const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <FeedTabProvider>
    <Navbar />
    <RailScrollReset />
    <MainShell leftRail={<LeftSideBar />} rightRail={<RightSideBar />}>
      {children}
    </MainShell>
  </FeedTabProvider>
);

export default MainLayout;
