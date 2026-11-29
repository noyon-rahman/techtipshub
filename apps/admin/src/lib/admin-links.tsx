import { cloneElement, isValidElement, type ReactNode } from "react";
import { HiOutlineHome, HiOutlineUserCircle } from "react-icons/hi2";
import {
  MdOutlineArticle,
  MdOutlineCategory,
  MdOutlineDashboard,
  MdOutlineDeleteOutline,
  MdOutlineFactCheck,
} from "react-icons/md";
import {
  PiBookmarkSimple,
  PiChartLineUp,
  PiChatsCircle,
  PiEnvelopeSimple,
  PiListMagnifyingGlass,
  PiNewspaperClipping,
  PiUsers,
} from "react-icons/pi";
import { siteUrl } from "./blog-routes";

export interface ILink {
  id: string;
  label: string;
  href: string;
  description: string;
  icon: ReactNode;
  /** Sidebar heading this link sits under. Order of the groups follows first appearance. */
  group?: string;
  /** One word for the collapsed rail and tight spaces. Falls back to `label`. */
  shortLabel?: string;
}

/**
 * Section labels are kept explicit so the sidebar, the breadcrumb and the page
 * title all read the same word for the same screen. Groups are ordered by
 * how often an editor touches them: what the site shows, who is on it, then
 * the record of what changed.
 */
export const ADMIN_GROUPS = [
  "Overview",
  "Content",
  "People",
  "Inbox",
  "Configuration",
] as const;

export const adminLinks: ILink[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    description: "Traffic, engagement and growth",
    icon: <MdOutlineDashboard />,
    group: "Overview",
  },
  {
    id: "analytics",
    label: "Analytics",
    href: "/analytics",
    description: "Day-by-day traffic and growth",
    icon: <PiChartLineUp />,
    group: "Overview",
  },
  {
    id: "manage-blogs",
    label: "Articles",
    href: "/articles",
    description: "Review, edit or remove articles",
    icon: <MdOutlineArticle />,
    group: "Content",
  },
  {
    id: "manage-comments",
    label: "Comments",
    href: "/comments",
    description: "Read and moderate discussions",
    icon: <PiChatsCircle />,
    group: "Content",
  },
  {
    id: "categories",
    label: "Categories",
    href: "/categories",
    description: "Group articles by topic",
    icon: <MdOutlineCategory />,
    group: "Content",
  },
  {
    id: "bookmarks",
    label: "Bookmarks",
    href: "/bookmarks",
    description: "Articles members have saved",
    icon: <PiBookmarkSimple />,
    group: "Content",
  },
  {
    id: "trash",
    label: "Trash",
    href: "/trash",
    description: "Removed articles and members",
    icon: <MdOutlineDeleteOutline />,
    group: "Content",
  },
  {
    id: "manage-users",
    label: "Members",
    href: "/members",
    description: "Roles, status and moderation",
    icon: <PiUsers />,
    group: "People",
  },
  {
    id: "newsletter",
    label: "Newsletter",
    href: "/newsletter",
    description: "The roundup, its issues and list",
    icon: <PiNewspaperClipping />,
    group: "Inbox",
  },
  {
    id: "messages",
    label: "Messages",
    href: "/messages",
    description: "Contact form submissions",
    icon: <PiEnvelopeSimple />,
    group: "Inbox",
  },
  {
    id: "moderation",
    label: "Moderation queue",
    shortLabel: "Queue",
    href: "/moderation",
    description: "Work through everything waiting on you",
    icon: <MdOutlineFactCheck />,
    group: "Inbox",
  },
  {
    id: "activity-log",
    label: "Activity log",
    shortLabel: "Activity",
    href: "/activity",
    description: "Who changed what, and when",
    icon: <PiListMagnifyingGlass />,
    group: "Configuration",
  },
  {
    id: "profile",
    label: "Profile",
    href: "/profile",
    description: "Your admin profile and account settings",
    icon: <HiOutlineUserCircle />,
    group: "Configuration",
  },
];

/**
 * Nav icons are authored without a size so one place can scale them: the
 * expanded rail draws them at 18, the collapsed rail and the drawer's header
 * can ask for another size without touching the data.
 */
export const navIcon = (icon: ReactNode, size = 18): ReactNode =>
  isValidElement<{ size?: number }>(icon) ? cloneElement(icon, { size }) : icon;

/**
 * Resolves the sidebar entry for a path. The longest matching href wins, so
 * `/members/<id>` stays under Members and a future nested route cannot fall
 * through to Dashboard.
 */
export const findAdminLink = (pathname?: string | null): ILink | undefined =>
  adminLinks
    .filter(
      (link) => pathname === link.href || pathname?.startsWith(`${link.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0];

/** The public site is a different origin, so this is a plain anchor. */
export const adminBackLinks: ILink[] = [
  {
    id: "back",
    label: "Back to site",
    href: siteUrl,
    description: "Leave the admin panel",
    icon: <HiOutlineHome />,
  },
];
