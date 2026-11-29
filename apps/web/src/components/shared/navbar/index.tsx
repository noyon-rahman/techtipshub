"use client";

import { writeBlogPath } from "@/lib/blog-routes";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@heroui/react";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlinePencilSquare } from "react-icons/hi2";
import { FiGrid, FiHome, FiMenu, FiX } from "react-icons/fi";
import { useUser } from "@/context/user.provider";
import FeedTabsSwitch from "@/components/modules/feed/feed-tabs-switch";
import { Logo } from "@/components/shared/logo";
import Container from "@/components/ui/container";
import LoginLogoutSwitch from "@/components/ui/login-logout-switch";
import StreakButton from "@/components/modules/streak/streak-button";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import NavbarSearchInput from "./navbar-search-input";
import { NavbarTitleBar, useNavbarTitle } from "./navbar-title";

/**
 * The site header.
 *
 * One row at every width, holding only what belongs on it: the brand, the
 * three feed lists where the bar can carry them, search, and the account
 * controls. The publication, contact and policy pages live in the footer, so
 * the bar is not a second directory.
 *
 * Narrow screens do not get a scaled-down copy of that row. There is no width
 * for the switch and a growing search field, so the switch moves into the
 * drawer, which is one tap away from the menu button, and the bar keeps only
 * the three things a phone needs: how to get anywhere (menu), where home is
 * (brand) and who you are (account). The menu button takes the far left, where
 * a thumb already rests.
 *
 * Search is the one control that cannot leave: the palette is the site's
 * search, so on tablets it becomes an icon in the same slot as the desktop
 * field and opens the same palette. The search page shares the feed action
 * layout, because it already has the page's own search field, but the three
 * feed lists stay on the feed itself.
 */
export const Navbar = () => {
  const pathname = usePathname();
  const { user } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  // An article and a member's public profile keep the feed's compact header
  // actions: readers reach them from the feed. The composer and editor keep
  // their own frame.
  const isReadingPage =
    Boolean(pathname?.startsWith("/users/")) ||
    (Boolean(pathname?.startsWith("/blogs/")) &&
      pathname !== writeBlogPath &&
      !pathname?.endsWith("/edit"));
  // The switch changes the feed list, so it lives on the feed alone. Reading
  // pages carry their own title bar with a way back instead.
  const showFeedTabs = pathname === "/";
  // A page that named itself (an article, a profile) gets a back arrow and its
  // title where the feed switch sits on the feed.
  const pageTitle = useNavbarTitle();
  const showPageTitle = !showFeedTabs && pageTitle !== null;
  const showFeedActions =
    pathname === "/" ||
    pathname === "/search" ||
    isReadingPage ||
    Boolean(pathname?.startsWith("/categories"));

  // A drawer left open must not survive a navigation it did not trigger: a
  // back gesture or a link inside the page would otherwise return the reader
  // to a menu covering the screen.
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  if (openForPath !== null && openForPath !== pathname) {
    setOpenForPath(null);
    setMenuOpen(false);
  }

  const toggleMenu = () => {
    const next = !menuOpen;
    setMenuOpen(next);
    setOpenForPath(next ? pathname : null);
  };

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setOpenForPath(null);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    setOpenForPath(null);
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-default/60 bg-content-1 dark:bg-background print:hidden">
        <div className="relative flex h-16 w-full items-center gap-4 px-4">
          {/* Menu and brand. Below lg a titled page shows its title here
              instead of the brand: there is no width for both. */}
          <div
            className={`flex items-center ${showPageTitle ? "min-w-0 flex-1 lg:flex-none lg:shrink-0" : "shrink-0"}`}
          >
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={toggleMenu}
              className="-ml-2 flex size-11 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:order-2 sm:ml-1 sm:size-9 lg:hidden"
            >
              {menuOpen ? (
                <FiX className="size-5" aria-hidden />
              ) : (
                <FiMenu className="size-5" aria-hidden />
              )}
            </button>

            <Link
              href="/"
              aria-label="TechTipsHub home"
              className={`items-center rounded-[6px] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:order-1 ${showPageTitle ? "hidden lg:flex" : "flex"}`}
            >
              <Logo size="md" wordClass="text-[1.0625rem] sm:text-lg" />
            </Link>

            {showPageTitle && (
              <div className="ml-1 min-w-0 flex-1 sm:order-3 lg:hidden">
                <NavbarTitleBar {...pageTitle} />
              </div>
            )}
          </div>

          {/* Only the feed carries the three lists in the centre; every other
              screen leaves it empty. */}
          {showFeedTabs && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-center px-4 lg:flex">
              <nav aria-label="Feeds" className="pointer-events-auto">
                <FeedTabsSwitch />
              </nav>
            </div>
          )}

          {/* On wide screens the title sits on the reading column's own
              edges. The overlay repeats the page frame (left rail, main
              column with the page container, right rail; see MainShell and
              the rails' widths), because the column is not centred on the
              viewport: the two rails differ in width. */}
          {showPageTitle && (
            <div className="pointer-events-none absolute inset-0 hidden lg:flex">
              <div aria-hidden className="w-60 shrink-0" />
              <div className="min-w-0 flex-1">
                <Container>
                  <div className="pointer-events-auto mx-auto flex h-16 max-w-read items-center">
                    <NavbarTitleBar {...pageTitle} />
                  </div>
                </Container>
              </div>
              <div aria-hidden className="hidden w-72 shrink-0 xl:block" />
            </div>
          )}

          {/* Actions: consistent 36px (h-9) height on sm+, 44px tap targets on phones */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!showFeedActions && (
              <div className="hidden w-64 items-center lg:flex">
                <NavbarSearchInput />
              </div>
            )}

            <div
              className={
                showFeedActions
                  ? "flex items-center"
                  : "flex items-center lg:hidden"
              }
            >
              <NavbarSearchInput compact />
            </div>

            {user ? (
              showFeedActions ? (
                <Link
                  href={writeBlogPath}
                  aria-label="Write a blog"
                  className="hidden size-9 items-center justify-center rounded-[6px] border border-default/60 text-default-600 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex"
                >
                  <HiOutlinePencilSquare className="size-4" aria-hidden />
                </Link>
              ) : (
                <Button
                  as={Link}
                  href={writeBlogPath}
                  size="sm"
                  radius="sm"
                  color="primary"
                  startContent={<HiOutlinePencilSquare className="text-base" />}
                  aria-label="Write a blog"
                  className="hidden h-9 rounded-[6px] px-3.5 text-sm font-semibold shadow-none transition-transform active:scale-95 sm:inline-flex"
                >
                  Write
                </Button>
              )
            ) : null}

            {user && <StreakButton />}

            <LoginLogoutSwitch />
          </div>
        </div>
      </header>

      {/* Mobile slide-over drawer. Rendered as a sibling outside <header> so
          header's backdrop-blur does not create a containing block for fixed positioning. */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeMenu}
              className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
            />

            <motion.aside
              id="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 flex h-dvh w-[min(20rem,86vw)] flex-col border-r border-default/60 bg-background shadow-2xl"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-default/60 px-4">
                <Link
                  href="/"
                  onClick={closeMenu}
                  aria-label="TechTipsHub home"
                  className="flex items-center rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Logo size="md" wordClass="text-[0.9375rem]" />
                </Link>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="Close menu"
                  className="-mr-2 flex size-11 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <FiX className="size-5" aria-hidden />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
                <NavbarSearchInput block />

                <nav aria-label="Browse">
                  <p className="mb-2 px-3 tth-label-sm">Browse</p>
                  <ul className="space-y-1">
                    {[
                      {
                        href: "/",
                        label: "Feed",
                        icon: <FiHome className="size-4" aria-hidden />,
                        active: pathname === "/",
                      },
                      {
                        href: "/categories",
                        label: "Categories",
                        icon: <FiGrid className="size-4" aria-hidden />,
                        active: Boolean(pathname?.startsWith("/categories")),
                      },
                    ].map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={closeMenu}
                          aria-current={item.active ? "page" : undefined}
                          className={`flex min-h-11 items-center gap-3 rounded-[6px] px-3 text-[0.9375rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            item.active
                              ? "bg-primary/12 font-semibold text-primary-accessible"
                              : "font-medium text-default-700 hover:bg-default-100 hover:text-foreground"
                          }`}
                        >
                          {item.icon}
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className="flex min-h-11 items-center justify-between rounded-[6px] border border-default/60 bg-content-1 px-3 py-2 text-sm font-medium text-default-700">
                  <span>Appearance</span>
                  <ThemeSwitch className="flex size-9 items-center justify-center rounded-[6px] hover:bg-default-100" />
                </div>
              </div>

              <div className="shrink-0 border-t border-default/60 bg-content-1/60 p-4">
                {user ? (
                  <Button
                    as={Link}
                    href={writeBlogPath}
                    onPress={closeMenu}
                    fullWidth
                    radius="sm"
                    color="primary"
                    className="min-h-11 rounded-[6px] font-semibold"
                    startContent={
                      <HiOutlinePencilSquare className="text-base" />
                    }
                  >
                    Write a blog
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      as={Link}
                      className="min-h-11 rounded-[6px] font-medium"
                      href="/login"
                      onPress={closeMenu}
                      fullWidth
                      radius="sm"
                      variant="bordered"
                    >
                      Log in
                    </Button>
                    <Button
                      as={Link}
                      className="min-h-11 rounded-[6px] font-semibold"
                      href="/signup"
                      onPress={closeMenu}
                      fullWidth
                      radius="sm"
                      color="primary"
                    >
                      Sign up
                    </Button>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
