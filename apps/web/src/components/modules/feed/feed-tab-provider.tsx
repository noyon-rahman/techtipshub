"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { TFeedTab } from "./feed-tabs";

interface IFeedTabContext {
  tab: TFeedTab;
  setTab: (tab: TFeedTab) => void;
}

const FeedTabContext = createContext<IFeedTabContext | null>(null);

/**
 * The one piece of state the header switch and the feed list share.
 *
 * It lives in the feed layout, above the navbar and the reading column, so a
 * press in the header changes the list below without a route.
 */
export const FeedTabProvider = ({
  children,
  initialTab = "recent",
}: {
  children: ReactNode;
  initialTab?: TFeedTab;
}) => {
  const [tab, setTab] = useState<TFeedTab>(initialTab);
  const value = useMemo(() => ({ tab, setTab }), [tab]);

  return (
    <FeedTabContext.Provider value={value}>{children}</FeedTabContext.Provider>
  );
};

export const useFeedTab = () => useContext(FeedTabContext);
