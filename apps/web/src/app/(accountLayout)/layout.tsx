import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import NavarDropdown from "@/components/ui/navbar-dropdown";
import UserSidebar from "@/components/shared/user-sidebar";

/** Every screen under `/profile` belongs to one signed-in member. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * The account screens: the profile (which is also its editor) and the article
 * list.
 *
 * They get their own header, with the brand and the account menu, instead of
 * the feed bar. The account rail below is the only navigation between the two
 * screens, and it carries the way back to the feed.
 */
const AccountLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <>
    <header className="sticky top-0 z-50 border-b border-default/60 bg-content-1 print:hidden">
      <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="TechTipsHub home"
          className="flex items-center rounded-[6px] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Logo size="md" wordClass="text-[1.0625rem] sm:text-lg" />
        </Link>

        <NavarDropdown />
      </div>
    </header>

    <div className="mx-auto flex w-full max-w-page flex-col px-4 sm:px-6 lg:flex-row lg:px-8">
      <UserSidebar />
      <main className="min-w-0 flex-1">
        <div className="py-8 lg:py-12 lg:pl-10">{children}</div>
      </main>
    </div>
  </>
);

export default AccountLayout;
