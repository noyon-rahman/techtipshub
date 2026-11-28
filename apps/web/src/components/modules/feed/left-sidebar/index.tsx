"use client";

import { ownProfilePath } from "@/lib/blog-routes";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/context/user.provider";
import {
  FiBookOpen,
  FiGrid,
  FiHelpCircle,
  FiHome,
  FiInfo,
  FiMail,
} from "react-icons/fi";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import UserAvatar from "@/components/ui/user-avatar";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const primaryItems: NavItem[] = [
  {
    href: "/",
    label: "Feed",
    icon: <FiHome className="text-xl" />,
  },
  {
    href: "/categories",
    label: "Categories",
    icon: <FiGrid className="text-xl" />,
  },
  {
    href: "/features",
    label: "Community",
    icon: <FiBookOpen className="text-xl" />,
  },
];

const moreItems: NavItem[] = [
  { href: "/about", label: "About", icon: <FiInfo className="text-xl" /> },
  {
    href: "/contact",
    label: "Contact",
    icon: <FiMail className="text-xl" />,
  },
];

const NavLink = ({ item, active }: { item: NavItem; active: boolean }) => (
  <Link
    href={item.href}
    aria-current={active ? "page" : undefined}
    className={`flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-[0.9375rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      active
        ? "bg-default-100 font-semibold text-foreground"
        : "font-medium text-default-700 hover:bg-default-100 hover:text-foreground"
    }`}
  >
    <span
      aria-hidden
      className={`shrink-0 ${active ? "text-foreground" : "text-default-600"}`}
    >
      {item.icon}
    </span>
    {item.label}
  </Link>
);

/**
 * The site index beside the feed.
 *
 * The icon-led list, the neutral current pill and the member block at the foot
 * come from the reference composition. The list switch lives in the header, so
 * this rail is only the pages that stay put. The ad that used to fill the rail
 * left with this pass; the feed's inline unit and the right rail still carry
 * that placement.
 */
const LeftSideBar = () => {
  const { user } = useUser();
  const pathname = usePathname();

  // `/search` is the feed filtered to a term, so `Feed` stays the current
  // destination there. A category page has its own row below.
  const isActive = (href: string) => {
    if (href === "/") {
      return (
        pathname === "/" ||
        pathname === "/personalized" ||
        pathname === "/following" ||
        pathname === "/search"
      );
    }

    return pathname?.startsWith(href) ?? false;
  };

  return (
    <aside className="tth-rail hidden w-60 shrink-0 lg:block">
      <div className="tth-rail-inner flex min-h-[calc(100dvh-var(--header-height))] flex-col px-3 py-5">
        <nav aria-label="Feed navigation">
          <div className="space-y-1">
            {primaryItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={!!isActive(item.href)}
              />
            ))}
          </div>

          <p className="px-3 pb-1 pt-6 tth-label text-default-600">More</p>
          <div className="space-y-1">
            {moreItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={!!isActive(item.href)}
              />
            ))}
          </div>
        </nav>

        <div className="mt-auto flex flex-col gap-3 pt-8">
          {user && (
            <Link
              href={ownProfilePath}
              className="flex items-center gap-3 rounded-[8px] px-2 py-2 transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <UserAvatar
                className="size-8 shrink-0"
                src={user.profilePicture}
                name={user.name}
                showFallback
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-default-600">
                  @{user.username}
                </span>
              </span>
            </Link>
          )}

          <Link
            href="/contact"
            className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-xs font-medium text-default-600 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <FiHelpCircle aria-hidden className="size-4" />
            Support and help
          </Link>

          <div className="flex items-center justify-between gap-2 px-2">
            <p className="text-[11px] text-default-500">
              &copy; {new Date().getFullYear()} TechTipsHub.
            </p>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-default-500">Theme</span>
              <ThemeSwitch className="flex size-8 items-center justify-center rounded-[6px] hover:bg-default-100" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default LeftSideBar;
