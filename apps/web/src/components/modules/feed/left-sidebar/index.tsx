"use client";

import { ownProfilePath, writeBlogPath } from "@/lib/blog-routes";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/context/user.provider";
import {
  FiBookmark,
  FiGrid,
  FiHome,
  FiSearch,
  FiSettings,
} from "react-icons/fi";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import UserAvatar from "@/components/ui/user-avatar";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const primaryNav: NavItem[] = [
  {
    href: "/",
    label: "Feed",
    icon: <FiHome className="size-[1.1rem]" />,
  },
  {
    href: "/search",
    label: "Search",
    icon: <FiSearch className="size-[1.1rem]" />,
  },
  {
    href: writeBlogPath,
    label: "Write",
    icon: <HiOutlinePencilSquare className="size-[1.1rem]" />,
  },
  {
    href: "/categories",
    label: "Categories",
    icon: <FiGrid className="size-[1.1rem]" />,
  },
];

const moreNav: NavItem[] = [
  {
    href: "/bookmarks",
    label: "Bookmarks",
    icon: <FiBookmark className="size-[1.1rem]" />,
  },
  {
    href: "/profile",
    label: "Settings",
    icon: <FiSettings className="size-[1.1rem]" />,
  },
];

const NavLink = ({ item, active }: { item: NavItem; active: boolean }) => (
  <Link
    href={item.href}
    aria-current={active ? "page" : undefined}
    className={`flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-[0.9375rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      active
        ? "bg-default-100 font-semibold text-foreground"
        : "font-medium text-default-600 hover:bg-default-100 hover:text-foreground"
    }`}
  >
    <span
      aria-hidden
      className={`shrink-0 ${active ? "text-foreground" : "text-default-500"}`}
    >
      {item.icon}
    </span>
    {item.label}
  </Link>
);

/**
 * The left rail for the feed and reading pages.
 *
 * Primary nav covers the four destinations a reader uses most. The "More"
 * group holds lower-frequency destinations so the main list stays short.
 * The user card and theme toggle anchor the bottom.
 */
const LeftSideBar = () => {
  const { user } = useUser();
  const pathname = usePathname();

  const isActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/";
    return pathname?.startsWith(item.href) ?? false;
  };

  return (
    <aside className="tth-rail hidden w-60 shrink-0 lg:block">
      <div className="tth-rail-inner flex min-h-[calc(100dvh-var(--header-height))] flex-col px-3 py-5">
        {/* Primary navigation */}
        <nav aria-label="Site navigation" className="space-y-0.5">
          {primaryNav.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item)} />
          ))}
        </nav>

        {/* More section */}
        <div className="mt-5 pt-5 border-t border-default/40">
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-widest text-default-400">
            More
          </p>
          <nav aria-label="More links" className="space-y-0.5">
            {moreNav.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(item)} />
            ))}
          </nav>
        </div>

        {/* Bottom: user identity + theme */}
        <div className="mt-auto flex flex-col gap-2 pt-6">
          {user && (
            <Link
              href={ownProfilePath}
              className="flex items-center gap-3 rounded-[8px] px-2 py-2.5 transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <UserAvatar
                className="size-8 shrink-0"
                src={user.profilePicture}
                name={user.name}
                showFallback
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-default-500">
                  @{user.username}
                </span>
              </span>
            </Link>
          )}

          <div className="flex items-center justify-between gap-2 px-2">
            <p className="text-[11px] text-default-400">
              &copy; {new Date().getFullYear()} TechTipsHub
            </p>
            <ThemeSwitch className="flex size-8 items-center justify-center rounded-[6px] hover:bg-default-100" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default LeftSideBar;
