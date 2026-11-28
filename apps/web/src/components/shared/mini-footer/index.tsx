import Link from "next/link";
import { categoriesPath } from "@/lib/feed-routes";

// Only real destinations. Inactive profiles are omitted rather than rendered
// as dead `href="#"` links or links to generic platform homepages.
const links = [
  { label: "All articles", href: "/" },
  { label: "Categories", href: categoriesPath },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookie" },
];

/**
 * The rail's last section: the pages that do not earn their own row in the
 * index, then the legal line. It is a plain section behind a hairline, not a
 * third card, so the rail keeps its rhythm.
 */
const MiniFooter = () => {
  return (
    <div className="w-full space-y-3 border-t border-default/60 pt-5">
      <h2 className="text-sm font-semibold">More</h2>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-default-600">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              className="rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href={link.href}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-default-500">
        {legalLinks.map((link) => (
          <Link
            key={link.href}
            className="rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            href={link.href}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default MiniFooter;
