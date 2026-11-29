"use client";

import {
  manageBlogsPath,
  ownProfilePath,
  writeBlogPath,
} from "@/lib/blog-routes";
import { categoriesPath, searchBasePath } from "@/lib/feed-routes";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/context/user.provider";
import {
  FiBookmark,
  FiFileText,
  FiGrid,
  FiHome,
  FiSearch,
} from "react-icons/fi";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import UserAvatar from "@/components/ui/user-avatar";
import { RailFollowing, RailStreak, RailTopics } from "./member-sections";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const iconClass = "size-[1.1rem]";

const browseNav: NavItem[] = [
  { href: "/", label: "Feed", icon: <FiHome className={iconClass} /> },
  {
    href: searchBasePath,
    label: "Search",
    icon: <FiSearch className={iconClass} />,
  },
  {
    href: categoriesPath,
    label: "Categories",
    icon: <FiGrid className={iconClass} />,
  },
  {
    href: writeBlogPath,
    label: "Write",
    icon: <HiOutlinePencilSquare className={iconClass} />,
  },
];

/**
 * The member's own places. Only shown when signed in: for a guest each one is
 * a login wall, and the header already offers the way in.
 */
const libraryNav: NavItem[] = [
  {
    href: "/bookmarks",
    label: "Bookmarks",
    icon: <FiBookmark className={iconClass} />,
  },
  {
    href: manageBlogsPath,
    label: "Your articles",
    icon: <FiFileText className={iconClass} />,
  },
];

const NavLink = ({ item, active }: { item: NavItem; active: boolean }) => (
  <Link
    href={item.href}
    aria-current={active ? "page" : undefined}
    className={`relative flex min-h-10 items-center gap-3 rounded-[6px] px-3 text-[0.9375rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      active
        ? "bg-default-100 font-semibold text-foreground"
        : "font-medium text-default-600 hover:bg-default-100 hover:text-foreground"
    }`}
  >
    {/* The 2px amber rule is the site's one mark for "you are here"
        (DESIGN.md); the fill alone reads the same as a hover. */}
    {active && (
      <span
        aria-hidden
        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
      />
    )}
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
 * The left rail for the feed and reading pages.
 *
 * Split by whose they are: "Browse" is the site's, the same for everyone;
 * "Your library", "Your topics" and "Following" are the member's own and only
 * exist once they are signed in. The streak row sits with the member's
 * identity because it is about them, not about the site. The member's identity and the theme toggle anchor the foot, so
 * the profile is reached from the person, not from a second "Settings" link
 * that went to the same page.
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
        <nav aria-labelledby="rail-browse-title">
          <p id="rail-browse-title" className="tth-label-sm mb-1.5 px-3">
            Browse
          </p>
          <ul className="space-y-0.5">
            {browseNav.map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={isActive(item)} />
              </li>
            ))}
          </ul>
        </nav>

        {user ? (
          <nav
            aria-labelledby="rail-library-title"
            className="mt-5 border-t border-default/60 pt-5"
          >
            <p id="rail-library-title" className="tth-label-sm mb-1.5 px-3">
              Your library
            </p>
            <ul className="space-y-0.5">
              {libraryNav.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} active={isActive(item)} />
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {user && <RailTopics />}
        {user && <RailFollowing username={user.username} />}

        {!user && (
          <p className="mt-5 border-t border-default/60 px-3 pt-5 text-sm leading-relaxed text-default-600">
            Sign in to bookmark articles, follow writers and keep a daily
            streak.
          </p>
        )}

        <div className="mt-auto flex flex-col gap-1 pt-6">
          {user && <RailStreak />}
          {user && (
            <Link
              href={ownProfilePath}
              aria-current={pathname === ownProfilePath ? "page" : undefined}
              className="flex items-center gap-3 rounded-[6px] px-2 py-2 transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
                <span className="block truncate text-xs text-default-600">
                  @{user.username} · Profile
                </span>
              </span>
            </Link>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-default/60 px-2 pt-3">
            <p className="text-xs text-default-600">
              &copy; {new Date().getFullYear()} TechTipsHub
            </p>
            <ThemeSwitch className="flex size-9 items-center justify-center rounded-[6px] text-default-600 hover:bg-default-100 hover:text-foreground" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default LeftSideBar;
