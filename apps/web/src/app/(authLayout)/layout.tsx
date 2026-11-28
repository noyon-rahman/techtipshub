import Link from "next/link";
import { Logo } from "@/components/shared/logo";

/**
 * The account screens: login, sign up and password reset.
 *
 * A signed-out form is not part of the reading app, so it gets its own header
 * with the brand and nothing else. The form shell below carries the way back to
 * the feed, and there is no footer here.
 */
const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    <header className="border-b border-default/60 bg-content-1">
      <div className="mx-auto flex h-16 w-full max-w-page items-center px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="TechTipsHub home"
          className="flex items-center rounded-[6px] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Logo size="md" wordClass="text-[1.0625rem] sm:text-lg" />
        </Link>
      </div>
    </header>
    {children}
  </>
);

export default AuthLayout;
