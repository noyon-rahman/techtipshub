"use client";

import { isBareSitePath } from "@/lib/site-frame";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface IProps {
  children: ReactNode;
  leftRail: ReactNode;
  rightRail: ReactNode;
}

/**
 * The site frame for every page that is not the feed, a publication page or a
 * legal document.
 *
 * Reading pages take the same two rails around their own container. The screens
 * in `isBareSitePath` (the unsubscribe page and a member's follower lists)
 * render without rails; the account and editor pages have their own layouts
 * entirely.
 */
const MainShell = ({ children, leftRail, rightRail }: IProps) => {
  const pathname = usePathname();

  if (isBareSitePath(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex w-full items-stretch">
      {leftRail}
      <main className="min-h-[calc(100dvh-var(--header-height))] min-w-0 flex-1">
        {children}
      </main>
      {rightRail}
    </div>
  );
};

export default MainShell;
