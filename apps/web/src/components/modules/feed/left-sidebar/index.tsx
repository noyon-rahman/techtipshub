"use client";

import { ownProfilePath } from "@/lib/blog-routes";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/context/user.provider";
import { FiGrid, FiHome } from "react-icons/fi";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import UserAvatar from "@/components/ui/user-avatar";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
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
 * The site index beside the feed and the reading pages.
 *
 * The three feed lists are tabs in the feed header, not links here, so the rail
 * holds the two destinations that are separate pages: the feed itself and the
 * category directory. The publication, contact and policy pages sit in the
 * footer.
 */
const LeftSideBar = () => {
  const { user } = useUser();
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname === "/search";
    }

    return pathname?.startsWith(href) ?? false;
  };

  return (
    <aside className="tth-rail hidden w-60 shrink-0 lg:block">
      <div className="tth-rail-inner flex min-h-[calc(100dvh-var(--header-height))] flex-col px-3 py-5">
        <nav aria-label="Site navigation" className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={!!isActive(item.href)}
            />
          ))}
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
