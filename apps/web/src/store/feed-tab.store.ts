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
      // The server cannot know the stored tab, so it always renders Recent.
      // Hydrating at module load would make the first client render disagree
      // with that HTML and React would discard the subtree, flashing Recent
      // before the stored tab. The provider rehydrates after mount instead.
      skipHydration: true,
    },
  ),
);
