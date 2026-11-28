"use client";

import { useUser } from "@/context/user.provider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { visibleFeedTabs } from "./feed-tabs";

/**
 * The three feed lists as one segmented switch.
 *
 * It sits in the header on the feed screens, where the reference's Recent /
 * For you / Following control sits. The phone row below `lg` keeps the same
 * list from the same source, so the two cannot disagree, and a signed-out
 * reader only gets the one list they can open.
 */
const FeedTabsSwitch = () => {
  const { user } = useUser();
  const pathname = usePathname();
  const tabs = visibleFeedTabs(Boolean(user));

  return (
    <div className="inline-flex items-center gap-1 rounded-[10px] border border-default/60 bg-default-100/70 p-1">
      {tabs.map((tab) => {
        const active = pathname === tab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-[6px] px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active
                ? "bg-content-1 font-semibold text-foreground shadow-sm"
                : "font-medium text-default-600 hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
};

export default FeedTabsSwitch;
