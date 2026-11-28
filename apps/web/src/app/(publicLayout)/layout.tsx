import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";
import { Logo } from "@/components/shared/logo";
import Footer from "@/components/shared/footer";

/**
 * The publication pages: About, Contact and Features.
 *
 * They are read outside the feed, so they get their own slim header instead of
 * the feed bar with its list switch, search and account controls. The footer
 * carries the publication, contact and policy links; the header offers the one
 * way back to the reading app.
 */
const PublicLayout: React.FC<{ children: React.ReactNode }> = ({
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

        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-2 rounded-[6px] text-sm font-medium text-primary-accessible underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <FiArrowLeft aria-hidden className="size-4" />
          Back to the feed
        </Link>
      </div>
    </header>
    {children}
    <Footer />
  </>
);

export default PublicLayout;
