"use client";

import { feedTabs } from "./feed-tabs";
import { useFeedTab } from "./feed-tab-provider";

/**
 * The three feed lists as one segmented switch.
 *
 * It sits in the header on the feed page, where the reference's Recent /
 * For you / Following control sits. The buttons write to the feed tab context,
 * so the list below changes in place and the URL stays `/`. The phone row uses
 * the same context and the same list.
 */
const FeedTabsSwitch = () => {
  const context = useFeedTab();

  if (!context) return null;

  const { tab, setTab, ready } = context;

  return (
    <div
      role="tablist"
      aria-label="Feed"
      className="inline-flex items-center gap-1 rounded-[10px] border border-default/60 bg-default-100/70 p-1"
    >
      {feedTabs.map((item) => {
        // Until the stored tab is read no pill is shown, so a reader whose
        // saved tab is not Recent never sees Recent highlighted first.
        const active = ready && tab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`feed-tab-${item.id}`}
            aria-selected={active}
            aria-controls="feed-list"
            onClick={() => setTab(item.id)}
            className={`cursor-pointer rounded-[6px] px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active
                ? "bg-content-1 font-semibold text-foreground shadow-sm"
                : "font-medium text-default-600 hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};

export default FeedTabsSwitch;
