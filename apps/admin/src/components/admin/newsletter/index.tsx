
import { focusRing } from "@/components/kit/tau";
import { useNewsletterSubscribers } from "@/hooks/admin-newsletter";
import { listParam, useAdminListParams } from "@/hooks/use-admin-list-params";
import { Skeleton } from "@heroui/skeleton";
import { useRef, type KeyboardEvent } from "react";

import CampaignsTab from "./campaigns-tab";
import SubscribersTab from "./subscribers-tab";

const TABS = [
  { id: "campaigns", label: "Campaigns" },
  { id: "subscribers", label: "Subscribers" },
] as const;

const NEWSLETTER_TAB = {
  tab: listParam({
    values: ["campaigns", "subscribers"] as const,
    default: "campaigns",
  }),
} as const;

const StatTile = ({
  label,
  value,
  tone = "default",
  loading,
}: {
  label: string;
  value: number;
  tone?: "success" | "danger" | "warning" | "default";
  loading?: boolean;
}) => {
  const colorMap = {
    success: "text-success-600 dark:text-success-400",
    danger: "text-danger-600 dark:text-danger-400",
    warning: "text-warning-600 dark:text-warning-500",
    default: "text-foreground",
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[10px] border border-default/60 bg-content-1 px-4 py-3">
      {loading ? (
        <Skeleton className="h-6 w-12 rounded" />
      ) : (
        <span className={`text-xl font-bold tabular-nums ${colorMap[tone]}`}>
          {value.toLocaleString()}
        </span>
      )}
      <span className="text-xs text-default-600">{label}</span>
    </div>
  );
};

/**
 * The newsletter screen.
 *
 * Two subjects with a shared job: an issue goes to the list. They sit in one
 * place because the first question about any send is "who is on the list", and
 * the second is "what went out last month".
 *
 * The chosen tab is in the URL, so a reload or a bookmark lands back on the
 * list the reader was reading.
 */
const NewsletterManager = () => {
  const filters = useAdminListParams(NEWSLETTER_TAB);
  const tab = filters.values.tab;
  const tabRef = useRef<HTMLDivElement>(null);

  const stats = useNewsletterSubscribers({ page: 1, limit: 1, status: "all" });
  const counts = stats.counts;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((entry) => entry.id === tab);
    let next: number | undefined;

    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;

    if (next === undefined) return;
    event.preventDefault();
    filters.set({ tab: TABS[next].id });
    tabRef.current
      ?.querySelectorAll<HTMLElement>('[role="tab"]')
      [next]?.focus();
  };

  return (
    <div className="space-y-5">
      <div
        aria-label="Subscriber health"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <StatTile
          label="Active subscribers"
          value={counts.active}
          tone="success"
          loading={stats.isLoading}
        />
        <StatTile
          label="Unsubscribed"
          value={counts.unsubscribed}
          loading={stats.isLoading}
        />
        <StatTile
          label="Bounced / Spam"
          value={counts.bounced + counts.complained}
          tone={counts.bounced + counts.complained > 0 ? "danger" : "default"}
          loading={stats.isLoading}
        />
        <StatTile
          label="Total ever"
          value={counts.total}
          loading={stats.isLoading}
        />
      </div>

      <div
        ref={tabRef}
        role="tablist"
        aria-label="Newsletter"
        onKeyDown={onKeyDown}
        className="flex items-center gap-1 border-b border-default/60"
      >
        {TABS.map((entry) => {
          const selected = entry.id === tab;

          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`newsletter-tab-${entry.id}`}
              aria-selected={selected}
              aria-controls={`newsletter-panel-${entry.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => filters.set({ tab: entry.id })}
              className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors ${focusRing} ${
                selected
                  ? "border-primary text-foreground"
                  : "border-transparent text-default-600 hover:text-foreground"
              }`}
            >
              {entry.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`newsletter-panel-${tab}`}
        aria-labelledby={`newsletter-tab-${tab}`}
      >
        {tab === "campaigns" ? <CampaignsTab /> : <SubscribersTab />}
      </div>
    </div>
  );
};

export default NewsletterManager;
