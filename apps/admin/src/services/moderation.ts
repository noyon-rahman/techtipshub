import { ApiError, request, type ListMeta } from "@/lib/api";
import type { IAdminComment } from "@/services/comments";
import type { IContactCounts, IContactMessage } from "@/services/messages";
import type { IBlog } from "@/types/admin";

/**
 * The moderation queue's four reads and the one write it starts.
 *
 * The queue is a shortcut screen: it counts the comments, the unread messages
 * and the articles, then lists the newest of each. Every call here is one the
 * screen that owns the list also makes, so a failure is reported per column
 * rather than as one dead page.
 */

/** The three figures `GET /admin/comments/counts` answers with. */
export interface ICommentCounts {
  total: number;
  last24h: number;
  last7d: number;
}

export interface INewestArticles {
  rows: IBlog[];
  /** `meta.total` from the public feed, the number of published articles. */
  total?: number;
}

export interface IUnreadMessages {
  rows: IContactMessage[];
  meta?: ListMeta;
  /** Absent when the API did not send the per-status block. */
  counts?: Partial<IContactCounts>;
}

/**
 * `GET /admin/comments/latest` (Admin): the newest comments, newest first.
 *
 * The answer is a bare array in `data`. A `data.result` shape is read as well,
 * because the list endpoint next door uses it and a queue should not go blank
 * over the difference.
 */
export const getLatestComments = async (
  limit = 10,
): Promise<IAdminComment[]> => {
  const { data } = await request<
    IAdminComment[] | { result?: IAdminComment[] }
  >({
    url: "/admin/comments/latest",
    method: "GET",
    params: { limit },
  });

  return Array.isArray(data) ? data : (data.result ?? []);
};

/** `GET /admin/comments/counts` (Admin): total, last 24 hours, last 7 days. */
export const getCommentCounts = async (): Promise<ICommentCounts> => {
  const { data } = await request<Partial<ICommentCounts>>({
    url: "/admin/comments/counts",
    method: "GET",
  });

  return {
    total: Number(data.total ?? 0),
    last24h: Number(data.last24h ?? 0),
    last7d: Number(data.last7d ?? 0),
  };
};

/**
 * `DELETE /admin/comments/:id` (Admin): a soft delete into the trash. The API
 * corrects the article's comment count and writes the audit entry.
 */
export const removeComment = (id: string) =>
  request<IAdminComment>({ url: `/admin/comments/${id}`, method: "DELETE" });

/**
 * `GET /admin/messages?status=new` (Admin): a fixed small page of the unread
 * inbox. The counts ride on the same answer, so the tile and the list can
 * never disagree.
 */
export const getUnreadMessages = async (
  limit: number,
): Promise<IUnreadMessages> => {
  const { data } = await request<{
    result?: IContactMessage[];
    meta?: ListMeta;
    counts?: Partial<IContactCounts>;
  }>({
    url: "/admin/messages",
    method: "GET",
    params: { page: 1, limit, status: "new" },
  });

  return { rows: data.result ?? [], meta: data.meta, counts: data.counts };
};

/**
 * `GET /blogs` (public): the newest published articles, for a first read.
 *
 * The public feed only documents its own two orders, so the queue asks for
 * `newest` rather than an admin sort expression. A body that is not a list is
 * refused instead of drawn as "no articles yet".
 */
export const getNewestArticles = async (
  limit: number,
): Promise<INewestArticles> => {
  const { data, meta } = await request<IBlog[]>({
    url: "/blogs",
    method: "GET",
    params: { limit, sort: "newest" },
  });

  if (!Array.isArray(data)) {
    throw new ApiError("The newest articles did not load.");
  }

  return { rows: data, total: meta?.total };
};
