import Link from "next/link";
import NewsletterSignup from "@/components/modules/newsletter/newsletter-signup";
import CategoriesCard from "./categories";
import PopularArticles from "./popular";
import { AdSlot } from "@/components/adsense";

/**
 * The pages this layout has no footer for. Without them here, a reader on the
 * feed or an article could not reach the policies or the contact page.
 */
const SITE_LINKS = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookie" },
  { label: "Guidelines", href: "/community-guidelines" },
];

/**
 * The site's right rail.
 *
 * Sections, not cards: hairlines and space separate them (DESIGN.md, "rules
 * over boxes"), because none of them is an object a reader picks from a list.
 * Order follows what a reader does next: something to read, somewhere to
 * browse, one thing to sign up for, then the ad and the site's own links. Each
 * section fetches its own data, so a slow list cannot hold up the signup form.
 */
const RightSideBar = () => {
  return (
    <aside className="tth-rail hidden w-72 shrink-0 xl:block">
      <div className="tth-rail-inner px-5 py-5">
        <div className="divide-y divide-default/60 [&>*]:py-5 [&>*:first-child]:pt-0">
          <PopularArticles />

          <CategoriesCard />

          <NewsletterSignup
            layout="stack"
            title="Monthly roundup"
            titleClassName="tth-label"
            description="One email a month with articles worth your time."
          />
        </div>

        <div className="tth-rail-ad">
          <AdSlot placement="right-rail" className="mt-0" />
        </div>

        <nav aria-label="Site" className="mt-5 border-t border-default/60 pt-4">
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {SITE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-6 items-center rounded text-xs text-default-600 underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
};

export default RightSideBar;
