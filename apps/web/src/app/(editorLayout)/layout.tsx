import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import NavarDropdown from "@/components/ui/navbar-dropdown";

/**
 * The writing screens: a new article and an edit.
 *
 * The composer and editor own the page width, so this layout adds only a slim
 * header with the brand and the account menu. It is not the feed bar and it
 * carries no rails or footer; the editor's own toolbar is the working surface.
 */
const EditorLayout: React.FC<{ children: React.ReactNode }> = ({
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

    {children}
  </>
);

export default EditorLayout;
