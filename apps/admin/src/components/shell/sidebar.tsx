import { useEffect, useId, useRef, type ComponentProps } from "react";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import UserAvatar from "@/components/ui/user-avatar";
import { LogoMark } from "@/components/logo";
import {
  FiChevronDown,
  FiExternalLink,
  FiLogOut,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { HiOutlinePencilSquare, HiOutlineUserCircle } from "react-icons/hi2";
import {
  TbLayoutSidebarLeftCollapse,
  TbLayoutSidebarLeftExpand,
} from "react-icons/tb";
import { useUser } from "@/context/user.provider";
import { manageBlogsPath, siteUrl } from "@/lib/blog-routes";
import { signOut } from "@/lib/session";
import {
  ADMIN_GROUPS,
  adminLinks,
  findAdminLink,
  navIcon,
} from "@/lib/admin-links";
import { useAdminShell } from "./admin-shell";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const rowBase =
  "group/nav relative flex items-center rounded-[6px] text-sm transition-colors";

/**
 * HeroUI's menu item takes an `href`, while the router's link takes `to`.
 * This adapter is what lets a dropdown row stay a real client-side link.
 */
type TMenuLinkProps = Omit<ComponentProps<typeof Link>, "to"> & {
  href: string;
};

const MenuLink = ({ href, ...props }: TMenuLinkProps) => (
  <Link to={href} {...props} />
);

/**
 * Admin navigation: a fixed rail at lg and up (collapsible to icons), a focus
 * trapped drawer below it. The rail is the quiet surface; the active screen is
 * the one place the amber appears.
 */
const AdminSidebar = () => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, setIsLoading: setUserLoading } = useUser();
  const { isNavOpen, closeNav, isRailCollapsed, toggleRail, openSearch } =
    useAdminShell();

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerFocusRef = useRef<HTMLElement | null>(null);
  const groupId = useId();

  const current = findAdminLink(pathname);

  useEffect(() => {
    if (!isNavOpen) return;

    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    triggerFocusRef.current = document.activeElement as HTMLElement | null;

    panel
      ?.querySelector<HTMLElement>('a[href], button:not([tabindex="-1"])')
      ?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeNav();
        return;
      }
      if (event.key !== "Tab" || !panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isNavOpen, closeNav]);

  // Hand focus back to whatever opened the drawer.
  useEffect(() => {
    if (isNavOpen) return;
    const previous = triggerFocusRef.current;
    triggerFocusRef.current = null;
    if (previous && document.contains(previous)) previous.focus();
  }, [isNavOpen]);

  // A route change means the drawer has done its job, so every nav link
  // closes it on click. The rail is untouched by a navigation.

  const handleLogout = async () => {
    try {
      await signOut();
    } finally {
      queryClient.clear();
      setUserLoading(true);
      closeNav();
      await navigate({ to: "/login" });
    }
  };

  const brand = (collapsed = false) => {
    if (collapsed) {
      return (
        <button
          type="button"
          onClick={toggleRail}
          aria-label="Expand navigation"
          title="Expand navigation"
          className={`group/brand relative flex items-center justify-center rounded-[6px] p-1 ${focusRing}`}
        >
          <LogoMark
            size="md"
            className="shrink-0 text-primary-400 transition-opacity group-hover/brand:opacity-0"
          />
          <TbLayoutSidebarLeftExpand
            aria-hidden
            className="absolute size-[18px] text-default-500 opacity-0 transition-opacity group-hover/brand:opacity-100"
          />
        </button>
      );
    }

    return (
      <Link
        to="/dashboard"
        className={`flex min-w-0 items-center gap-2.5 rounded-[6px] ${focusRing}`}
        aria-label="TechTipsHub admin dashboard"
      >
        {/* The mark is the one amber fill at rest, here paired with a small
            section switcher affordance so the rail reads as the panel's own
            header rather than more nav. */}
        <LogoMark size="md" className="shrink-0 text-primary-400" />
        <span className="flex min-w-0 flex-col leading-none">
          <span className="truncate font-[family-name:var(--type-editorial)] text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
            TechTipsHub
          </span>
          <span className="mt-1 text-[0.6875rem] font-medium text-default-600">
            Admin panel
          </span>
        </span>
      </Link>
    );
  };

  const searchTrigger = (collapsed: boolean, onBeforeOpen?: () => void) => (
    <div className={collapsed ? "px-2 pb-1 pt-2" : "px-3 pb-1 pt-2"}>
      <button
        type="button"
        onClick={() => {
          onBeforeOpen?.();
          openSearch();
        }}
        aria-label="Search or jump to"
        title={collapsed ? "Search or jump (Ctrl K)" : undefined}
        className={`flex w-full items-center rounded-[8px] border border-default/60 bg-content-1 text-[0.8125rem] text-default-600 transition-colors hover:border-default-300 hover:bg-default-100/60 hover:text-foreground ${focusRing} ${
          collapsed
            ? "h-10 justify-center px-0"
            : "h-9 justify-between gap-2 px-2.5"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <FiSearch
            aria-hidden
            className="size-3.5 shrink-0 text-default-500"
          />
          {!collapsed && <span className="truncate">Search or jump</span>}
        </span>
        {!collapsed && (
          <kbd
            aria-hidden
            className="shrink-0 rounded border border-default/70 bg-default-50 px-1.5 py-0.5 font-sans text-[0.6875rem] font-medium text-default-600"
          >
            Ctrl K
          </kbd>
        )}
      </button>
    </div>
  );

  const navLink = (
    link: (typeof adminLinks)[number],
    collapsed: boolean,
    onNavigate?: () => void,
  ) => {
    const active = link.href === current?.href;

    return (
      <Link
        to={link.href}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? link.label : undefined}
        title={collapsed ? link.label : undefined}
        onClick={onNavigate}
        className={`${rowBase} ${
          collapsed
            ? "mx-1.5 min-h-11 justify-center rounded-[8px] lg:min-h-10"
            : "min-h-11 gap-2.5 rounded-[8px] px-2.5 lg:min-h-9"
        } ${focusRing} ${
          active
            ? "bg-content-1 font-medium text-foreground shadow-[0_1px_2px_rgba(20,19,21,0.06)] dark:bg-default-100 dark:shadow-none"
            : "text-default-700 hover:bg-default-100/70 hover:text-foreground"
        }`}
      >
        <span
          aria-hidden
          className={`shrink-0 transition-colors ${
            active
              ? "text-primary-accessible"
              : "text-default-500 group-hover/nav:text-foreground"
          }`}
        >
          {navIcon(link.icon, collapsed ? 20 : 18)}
        </span>
        {!collapsed && <span className="truncate">{link.label}</span>}
      </Link>
    );
  };

  const nav = (collapsed: boolean, onNavigate?: () => void) => (
    <nav
      aria-label="Admin"
      className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-3 pt-2"
    >
      {ADMIN_GROUPS.map((groupName) => {
        const links = adminLinks.filter((link) => link.group === groupName);
        if (links.length === 0) return null;
        const isPrimary = groupName === "Overview";

        return (
          <div key={groupName} className="pb-1 last:pb-0">
            {collapsed
              ? !isPrimary && (
                  <p
                    aria-hidden
                    className="mx-auto my-2 h-px w-5 rounded bg-default/60"
                  />
                )
              : !isPrimary && (
                  <p className="tth-label-sm px-2.5 pb-1 pt-4 text-default-500">
                    {groupName}
                  </p>
                )}
            <ul className="space-y-0.5">
              {links.map((link) => (
                <li key={link.id}>{navLink(link, collapsed, onNavigate)}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const accountSwitcher = (collapsed: boolean) => (
    <div className={collapsed ? "px-2 pt-2" : "px-3 pt-2.5"}>
      <Dropdown placement="right-start" shouldBlockScroll={false}>
        <DropdownTrigger>
          <Button
            isIconOnly={collapsed}
            variant="light"
            aria-label="Account menu"
            className={`flex h-auto w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left data-[hover=true]:bg-default-100/80 ${focusRing} ${
              collapsed ? "justify-center" : "justify-start"
            }`}
          >
            <UserAvatar
              src={user?.profilePicture}
              size="sm"
              className="size-8 shrink-0 object-cover"
              name={(user?.fullName || user?.username || "?")
                .charAt(0)
                .toUpperCase()}
            />
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {user?.fullName || user?.username || "Signed in"}
                  </span>
                  <span className="block truncate text-[0.6875rem] text-default-600">
                    {user?.role ?? "Admin"}
                  </span>
                </span>
                <FiChevronDown
                  aria-hidden
                  className="size-4 shrink-0 text-default-500"
                />
              </>
            )}
          </Button>
        </DropdownTrigger>
        <DropdownMenu aria-label="Account" classNames={{ base: "min-w-56" }}>
          <DropdownItem
            key="profile"
            as={MenuLink}
            href="/profile"
            textValue="Your profile"
            startContent={
              <HiOutlineUserCircle aria-hidden className="size-4" />
            }
          >
            Your profile
          </DropdownItem>
          <DropdownItem
            key="articles"
            as={MenuLink}
            href={manageBlogsPath}
            textValue="Your articles"
            startContent={
              <HiOutlinePencilSquare aria-hidden className="size-4" />
            }
          >
            Your articles
          </DropdownItem>
          <DropdownItem
            key="site"
            href={siteUrl}
            textValue="Back to the site"
            startContent={<FiExternalLink aria-hidden className="size-4" />}
          >
            Back to the site
          </DropdownItem>
          <DropdownItem
            key="logout"
            color="danger"
            textValue="Log out"
            onPress={handleLogout}
            startContent={<FiLogOut aria-hidden className="size-4" />}
          >
            Log out
          </DropdownItem>
        </DropdownMenu>
      </Dropdown>
    </div>
  );

  return (
    <>
      {isNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close admin menu"
            tabIndex={-1}
            onClick={closeNav}
            className="absolute inset-0 cursor-default bg-overlay/50"
          />
          <div
            ref={panelRef}
            id="admin-nav-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] flex-col border-r border-default/60 bg-admin-paper shadow-xl"
          >
            <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-default/60 px-3">
              {brand()}
              <button
                type="button"
                onClick={closeNav}
                className={`inline-flex size-11 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground ${focusRing}`}
              >
                <FiX aria-hidden className="size-5" />
                <span className="sr-only">Close admin menu</span>
              </button>
            </div>
            {accountSwitcher(false)}
            {searchTrigger(false, closeNav)}
            {nav(false, closeNav)}
          </div>
        </div>
      )}

      <aside
        id={groupId}
        data-collapsed={isRailCollapsed ? "true" : undefined}
        className="hidden shrink-0 bg-transparent lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:h-dvh lg:w-[var(--admin-rail-width)] lg:flex-col"
      >
        <div
          className={`flex h-14 shrink-0 items-center ${
            isRailCollapsed ? "justify-center px-2" : "justify-between px-3.5"
          }`}
        >
          {brand(isRailCollapsed)}
          {!isRailCollapsed && (
            <button
              type="button"
              onClick={toggleRail}
              aria-pressed={isRailCollapsed}
              className={`inline-flex size-8 items-center justify-center rounded-[6px] text-default-500 transition-colors hover:bg-default-100 hover:text-foreground ${focusRing}`}
            >
              <TbLayoutSidebarLeftCollapse
                aria-hidden
                className="size-[18px]"
              />
              <span className="sr-only">Collapse the navigation rail</span>
            </button>
          )}
        </div>

        {accountSwitcher(isRailCollapsed)}
        {searchTrigger(isRailCollapsed)}
        {nav(isRailCollapsed)}
      </aside>
    </>
  );
};

export default AdminSidebar;
