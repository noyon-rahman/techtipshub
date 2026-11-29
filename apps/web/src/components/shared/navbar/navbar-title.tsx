"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { create } from "zustand";
import { FiArrowLeft } from "react-icons/fi";
import { MdVerified } from "react-icons/md";
import { feedPath } from "@/lib/feed-routes";

interface ITitle {
  title: string;
  /** A muted second line, such as a count. */
  subtitle?: string;
  verified?: boolean;
}

/**
 * The title the header shows in place of the feed switch. The header lives in
 * the layout and cannot read a page's data, so a page names itself here with
 * `<NavbarTitle>` and the header draws it.
 */
const useNavbarTitleStore = create<{
  current: ITitle | null;
  set: (title: ITitle | null) => void;
}>((set) => ({
  current: null,
  set: (current) => set({ current }),
}));

export const useNavbarTitle = () =>
  useNavbarTitleStore((store) => store.current);

/**
 * Put on a page to give the header its title. Renders nothing itself; the
 * title is cleared when the page goes, so the next page never inherits it.
 */
export const NavbarTitle = ({ title, subtitle, verified }: ITitle) => {
  const set = useNavbarTitleStore((store) => store.set);

  useEffect(() => {
    set({ title, subtitle, verified });
    return () => set(null);
  }, [set, title, subtitle, verified]);

  return null;
};

/**
 * The back arrow and the page's title, in the header's centre slot.
 *
 * "Back" returns to where the reader came from when that was this site, so the
 * feed keeps its scroll and its tab. A reader who arrived from a search engine
 * or a shared link has nothing here to go back to, so they go to the feed
 * instead of leaving the site.
 */
export const NavbarTitleBar = ({ title, subtitle, verified }: ITitle) => {
  const router = useRouter();

  const goBack = () => {
    let cameFromHere = false;
    try {
      cameFromHere =
        document.referrer !== "" &&
        new URL(document.referrer).origin === window.location.origin;
    } catch {
      cameFromHere = false;
    }

    if (cameFromHere && window.history.length > 1) router.back();
    else router.push(feedPath);
  };

  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={goBack}
        aria-label="Back"
        className="flex size-9 shrink-0 items-center justify-center rounded-[6px] text-foreground transition-colors hover:bg-default-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <FiArrowLeft aria-hidden className="size-5" />
      </button>
      <div className="min-w-0">
        <p className="flex min-w-0 items-center gap-1.5 text-[1.0625rem] font-semibold leading-tight text-foreground">
          <span className="truncate">{title}</span>
          {verified && (
            <MdVerified
              aria-label="Verified"
              className="size-4 shrink-0 text-primary-accessible"
            />
          )}
        </p>
        {subtitle && (
          <p className="truncate text-xs text-default-600">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
