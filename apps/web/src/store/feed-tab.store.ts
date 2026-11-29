import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TFeedTab } from "@/components/modules/feed/feed-tabs";

interface FeedTabState {
  tab: TFeedTab;
  setTab: (tab: TFeedTab) => void;
}

export const useFeedTabStore = create<FeedTabState>()(
  persist(
    (set) => ({
      tab: "recent",
      setTab: (tab) => set({ tab }),
    }),
    {
      name: "feed-tab",
    },
  ),
);
