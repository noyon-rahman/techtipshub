"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useFeedTabStore } from "@/store/feed-tab.store";
import type { TFeedTab } from "./feed-tabs";

interface IFeedTabContext {
  tab: TFeedTab;
  setTab: (tab: TFeedTab) => void;
}

const FeedTabContext = createContext<IFeedTabContext | null>(null);

/**
 * Bridges the Zustand feed-tab store into the React tree so every component
 * that already reads from this context keeps working unchanged.
 *
 * The selected tab is persisted to localStorage by the store, so the reader's
 * last choice survives a page refresh.
 */
export const FeedTabProvider = ({
  children,
}: {
  children: ReactNode;
  /** No longer used: initial tab comes from the persisted store. */
  initialTab?: TFeedTab;
}) => {
  const { tab, setTab } = useFeedTabStore();

  return (
    <FeedTabContext.Provider value={{ tab, setTab }}>
      {children}
    </FeedTabContext.Provider>
  );
};

export const useFeedTab = () => useContext(FeedTabContext);
