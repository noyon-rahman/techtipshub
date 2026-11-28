import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";

/**
 * The legal documents read on their own.
 *
 * A policy is not part of the site's reading flow, so it does not carry the
 * feed rails, the publication footer or the full header. The one link back to
 * the site is the way out, and the document below it keeps the full width for
 * its title and prose.
 */
const LegalLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    <header className="border-b border-default/60 bg-content-1">
      <div className="mx-auto flex h-16 w-full max-w-page items-center px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-2 rounded-[6px] text-sm font-medium text-primary-accessible underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <FiArrowLeft aria-hidden className="size-4" />
          Back to TechTipsHub
        </Link>
      </div>
    </header>
    {children}
  </>
);

export default LegalLayout;
