import type { IBlog, IUser } from "@techtipshub/shared";

/**
 * The dashboard payload, as `GET /admin/overview` answers it.
 *
 * Every field is optional because the API composes it from several counts and
 * a screen must never invent a number that did not arrive. A missing value
 * renders as "0" or as nothing, never as a guess.
 */

export interface IAdminChange {
  value: number;
  previous: number;
  /** Pre-formatted, e.g. "+12.5%". */
  change: string;
  type: "increase" | "decrease" | "no change";
}

export interface IAdminTopArticle {
  _id: string;
  title: string;
  slug: string;
  totalViews?: number;
  totalComments?: number;
  upVotes?: number;
  downVotes?: number;
  createdAt?: string;
  author?: { fullName?: string; username?: string; profilePicture?: string };
}

export type TAdminRecentType = "blog" | "member" | "comment";

export interface IAdminRecentItem {
  type: TAdminRecentType;
  id: string;
  title?: string;
  excerpt?: string;
  /** Public-site path for the item, e.g. `/blogs/slug` or `/users/@name`. */
  href?: string;
  createdAt?: string;
  actor?: { fullName?: string; username?: string };
}

export interface IAdminOverview {
  /** Last-7-day counts for the "Worth a look" block; keys are read by name. */
  pending?: Record<string, unknown>;
  today?: {
    views?: number;
    comments?: number;
    upvotes?: number;
    newMembers?: number;
  };
  week?: {
    views?: IAdminChange;
    comments?: IAdminChange;
    newMembers?: IAdminChange;
    upvotes?: IAdminChange;
  };
  topArticles?: IAdminTopArticle[];
  recent?: IAdminRecentItem[];
}

export type TArticleStatus = "draft" | "published";

export interface IArticleListParams {
  page: number;
  limit: number;
  searchTerm?: string;
  status?: TArticleStatus;
  sort?: string;
}

export type { IBlog, IUser };
