/**
 * The feed's three lists, as tabs rather than routes.
 *
 * The switch and the list share one client state, so choosing a tab never
 * changes the URL. `Recent` is newest first, `For you` is the reader's own
 * order, and `Following` is the writers they chose. A signed-out reader can
 * still open all three; the Following panel asks them to sign in.
 */
export type TFeedTab = "recent" | "for-you" | "following";

export interface IFeedTab {
  id: TFeedTab;
  label: string;
}

export const feedTabs: IFeedTab[] = [
  { id: "recent", label: "Recent" },
  { id: "for-you", label: "For you" },
  { id: "following", label: "Following" },
];

export const feedTabLabel = (tab: TFeedTab) =>
  feedTabs.find((item) => item.id === tab)?.label ?? "Recent";
