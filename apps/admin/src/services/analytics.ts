import { request } from "@/lib/api";
import type { IAdminOverview } from "@/types/admin";

/**
 * `GET /admin/activity?days=` (Admin): one point per day, oldest first.
 *
 * The API clamps `days` to 7..90 and fills every day in the window, so a day
 * with nothing recorded arrives as zeros rather than a gap. The date is a
 * `YYYY-MM-DD` day key, read in UTC by the screen.
 */
export interface IAdminActivityPoint {
  date: string;
  views: number;
  comments: number;
  blogs: number;
  members: number;
  upvotes: number;
  downvotes: number;
}

/** A member the overview ranks by output in the last 30 days. */
export interface IAdminTopContributor {
  _id: string;
  fullName?: string;
  username?: string;
  profilePicture?: string;
  published?: number;
  totalViews?: number;
}

/**
 * The overview's check counts. The API owns the keys; the screen renders
 * whatever it receives and labels only the keys it recognises, so this stays
 * an open bag on purpose.
 */
export type TAdminHealth = Record<string, unknown>;

/**
 * The dashboard payload plus the two blocks only the analytics screen reads.
 * Declared here rather than widened in `types/admin.ts` so the dashboard's
 * contract stays as narrow as the dashboard itself.
 */
export interface IAdminAnalyticsOverview extends IAdminOverview {
  topContributors?: IAdminTopContributor[];
  health?: TAdminHealth;
}

/**
 * `GET /admin/overview` (Admin), with the ranking and the health checks.
 *
 * Same endpoint and cache key as the dashboard, so arriving here after the
 * dashboard reuses the payload it already fetched.
 */
export const getAnalyticsOverview = async () => {
  const { data } = await request<IAdminAnalyticsOverview>({
    url: "/admin/overview",
    method: "GET",
  });

  return data;
};

/** `GET /admin/activity?days=` (Admin). `days` is the window the chart draws. */
export const getAdminActivity = async (days: number) => {
  const { data } = await request<IAdminActivityPoint[]>({
    url: "/admin/activity",
    method: "GET",
    params: { days },
  });

  return data;
};
