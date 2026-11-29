"use client";

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useFeedTabStore } from "@/store/feed-tab.store";
import type { TFeedTab } from "./feed-tabs";

interface IFeedTabContext {
  tab: TFeedTab;
  setTab: (tab: TFeedTab) => void;
  /** False until the stored tab has been read; the switch shows no active pill. */
  ready: boolean;
}

const FeedTabContext = createContext<IFeedTabContext | null>(null);

/** Hydration is an event, not a value, so the snapshot is the flag itself. */
const subscribeToHydration = (onChange: () => void) =>
  useFeedTabStore.persist?.onFinishHydration(onChange) ?? (() => {});

/**
 * Bridges the Zustand feed-tab store into the React tree so every component
 * that already reads from this context keeps working unchanged.
 *
 * The selected tab is persisted to localStorage, but it is read after mount
 * rather than at module load. The stored tab is unknown to the server, so
 * committing it on the first render would disagree with the prerendered Recent
 * view and React would throw the subtree away. Waiting for `ready` lets the
 * switch settle on the stored tab once, with no Recent flash.
 */
export const FeedTabProvider = ({ children }: { children: ReactNode }) => {
  const { tab, setTab } = useFeedTabStore();
  const ready = useSyncExternalStore(
    subscribeToHydration,
    () => useFeedTabStore.persist?.hasHydrated() ?? true,
    () => false,
  );

  useEffect(() => {
    if (!useFeedTabStore.persist?.hasHydrated()) {
      void useFeedTabStore.persist?.rehydrate();
    }
  }, []);

  return (
    <FeedTabContext.Provider value={{ tab, setTab, ready }}>
      {children}
    </FeedTabContext.Provider>
  );
};

export const useFeedTab = () => useContext(FeedTabContext);
