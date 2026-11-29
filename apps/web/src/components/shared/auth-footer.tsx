import Container from "@/components/ui/container";
import { legalConfig, legalPages } from "@/config/legal";
import Link from "next/link";

/**
 * Stripped-down footer for the account screens (login, sign up, password
 * reset). No invitation, no directory, no newsletter: just the legal links
 * and the copyright, so the form is the only thing asking for attention.
 *
 * Style mirrors the policies band at the bottom of the main footer so the
 * two feel like the same site. The warm `default-50` wash closes the page
 * without repeating the content background, and the `border-t` replaces the
 * `border-b` that the auth shell's `<main>` used to carry when there was no
 * footer below it.
 */
const AuthFooter = () => (
  <footer className="border-t border-default bg-default-50 print:hidden">
    <Container>
      <div className="flex flex-col gap-4 py-5 text-xs text-default-600 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <nav aria-label="Policies">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {legalPages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="inline-flex min-h-8 items-center underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/70"
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="shrink-0 sm:text-right">
          &copy; {new Date().getFullYear()} {legalConfig.operator}
        </p>
      </div>
    </Container>
  </footer>
);

export default AuthFooter;
