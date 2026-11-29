/**
 * queryOptions factories shared between route loaders and hooks.
 *
 * A single source of truth means the loader's `ensureQueryData` and the
 * component's `useQuery` hit the same cache entry: no double-fetch and no
 * stale-data mismatch when navigating back.
 *
 * Keys come from `./keys.ts`; import the key factory when you need to
 * invalidate without a full queryOptions call.
 */
import { queryOptions } from "@tanstack/react-query";
import {
  getAdminBlogList,
  getAdminBlog,
  getAdminTrashedBlogList,
} from "@/services/admin/blogs";
import {
  getAdminUsers,
  getAdminMember,
  getMemberFollowers,
  getMemberFollowing,
} from "@/services/admin/members";
import {
  getAdminComments,
  getCommentCounts,
  getLatestComments,
  getTrashedComments,
} from "@/services/admin/comments";
import { getAdminBookmarks } from "@/services/admin/bookmarks";
import {
  getContactMessages,
  getContactMessage,
} from "@/services/admin/messages";
import {
  getAdminCategories,
  getTrashedCategories,
} from "@/services/admin/categories";
import { getAdminOverview } from "@/services/admin/overview";
import { getAdminLogs } from "@/services/admin/activity";
import {
  getTrashedUsers,
  getTrashCounts,
  getTrashedUserCount,
} from "@/services/admin/trash";
import {
  getSubscribers,
  getCampaigns,
  getCampaign,
  getCampaignProgress,
  getCampaignSuggestion,
} from "@/services/admin/newsletter";
import {
  overviewKeys,
  blogKeys,
  trashKeys,
  memberKeys,
  bookmarkKeys,
  commentKeys,
  messageKeys,
  categoryKeys,
  newsletterKeys,
  activityKeys,
} from "./keys";
import type {
  IAdminBlogsParams,
  IAdminMembersParams,
  IAdminTrashParams,
  IAdminCategoriesParams,
  IAdminCommentsParams,
  IAdminMessagesParams,
  IAdminBookmarksParams,
} from "@/types/admin.type";

// ─── Dashboard ───────────────────────────────────────────────────────────────

export const adminOverviewOptions = () =>
  queryOptions({
    queryKey: overviewKeys.all(),
    queryFn: () => getAdminOverview(),
    staleTime: 60_000,
  });

// ─── Articles ────────────────────────────────────────────────────────────────

export const adminBlogsOptions = (params: IAdminBlogsParams = {}) =>
  queryOptions({
    queryKey: blogKeys.list(params),
    queryFn: () =>
      getAdminBlogList(params as Parameters<typeof getAdminBlogList>[0]),
    staleTime: 30_000,
  });

export const adminBlogDetailOptions = (id: string) =>
  queryOptions({
    queryKey: blogKeys.detail(id),
    queryFn: () => getAdminBlog(id),
    staleTime: 60_000,
    enabled: Boolean(id),
  });

// ─── Members ─────────────────────────────────────────────────────────────────

export const adminMembersOptions = (params: IAdminMembersParams = {}) =>
  queryOptions({
    queryKey: memberKeys.list(params),
    queryFn: () => getAdminUsers(params),
    staleTime: 30_000,
  });

export const adminMemberDetailOptions = (id?: string) =>
  queryOptions({
    queryKey: memberKeys.detail(id ?? ""),
    queryFn: () => getAdminMember(id!),
    enabled: Boolean(id),
    staleTime: 30_000,
  });

export const adminMemberFollowersOptions = (id?: string) =>
  queryOptions({
    queryKey: memberKeys.followers(id ?? ""),
    queryFn: () => getMemberFollowers(id!, { page: 1, limit: 6 }),
    enabled: Boolean(id),
  });

export const adminMemberFollowingOptions = (id?: string) =>
  queryOptions({
    queryKey: memberKeys.following(id ?? ""),
    queryFn: () => getMemberFollowing(id!, { page: 1, limit: 6 }),
    enabled: Boolean(id),
  });

// ─── Comments ────────────────────────────────────────────────────────────────

export const adminCommentsOptions = (params: IAdminCommentsParams = {}) =>
  queryOptions({
    queryKey: commentKeys.list(params),
    queryFn: () =>
      getAdminComments(params as Parameters<typeof getAdminComments>[0]),
    staleTime: 30_000,
  });

export const adminCommentCountsOptions = () =>
  queryOptions({
    queryKey: commentKeys.counts(),
    queryFn: () => getCommentCounts(),
    staleTime: 30_000,
  });

export const adminLatestCommentsOptions = (limit = 10) =>
  queryOptions({
    queryKey: commentKeys.latest(),
    queryFn: () => getLatestComments(limit),
    staleTime: 30_000,
  });

export const adminTrashedCommentsOptions = () =>
  queryOptions({
    queryKey: trashKeys.comments.list(),
    queryFn: () => getTrashedComments(),
    staleTime: 30_000,
  });

// ─── Bookmarks ───────────────────────────────────────────────────────────────

export const adminBookmarksOptions = (params: IAdminBookmarksParams = {}) =>
  queryOptions({
    queryKey: bookmarkKeys.list(params),
    queryFn: () => getAdminBookmarks(params),
    staleTime: 30_000,
  });

// ─── Messages ────────────────────────────────────────────────────────────────

export const adminMessagesOptions = (params: IAdminMessagesParams = {}) =>
  queryOptions({
    queryKey: messageKeys.list(params),
    queryFn: () =>
      getContactMessages(params as Parameters<typeof getContactMessages>[0]),
    staleTime: 30_000,
  });

export const adminMessageDetailOptions = (id?: string) =>
  queryOptions({
    queryKey: messageKeys.detail(id ?? ""),
    queryFn: () => getContactMessage(id!),
    enabled: Boolean(id),
  });

// ─── Categories ──────────────────────────────────────────────────────────────

export const adminCategoriesOptions = (params: IAdminCategoriesParams = {}) =>
  queryOptions({
    queryKey: categoryKeys.list(params),
    queryFn: () => getAdminCategories(params),
    staleTime: 60_000,
  });

export const adminTrashedCategoriesOptions = () =>
  queryOptions({
    queryKey: trashKeys.categories.all(),
    queryFn: () => getTrashedCategories(),
    staleTime: 30_000,
  });

// ─── Trash ───────────────────────────────────────────────────────────────────

export const adminTrashedBlogsOptions = (params: IAdminTrashParams = {}) =>
  queryOptions({
    queryKey: trashKeys.blogs.list(params),
    queryFn: () => getAdminTrashedBlogList(params),
    staleTime: 30_000,
  });

export const adminTrashedMembersOptions = (params: IAdminTrashParams = {}) =>
  queryOptions({
    queryKey: trashKeys.members.list(params),
    queryFn: () => getTrashedUsers(params),
    staleTime: 30_000,
  });

export const adminTrashCountsOptions = () =>
  queryOptions({
    queryKey: trashKeys.counts(),
    queryFn: () => getTrashCounts(),
    staleTime: 30_000,
  });

export const adminTrashedUserCountOptions = () =>
  queryOptions({
    queryKey: trashKeys.userCount(),
    queryFn: () => getTrashedUserCount(),
    staleTime: 30_000,
  });

// ─── Newsletter ───────────────────────────────────────────────────────────────

export const adminNewsletterSubscribersOptions = (
  params: Parameters<typeof getSubscribers>[0] = {},
) =>
  queryOptions({
    queryKey: newsletterKeys.subscribers.list(params),
    queryFn: () => getSubscribers(params),
    staleTime: 30_000,
  });

export const adminNewsletterCampaignsOptions = (
  params: { page?: number; limit?: number } = {},
) =>
  queryOptions({
    queryKey: newsletterKeys.campaigns.list(params),
    queryFn: () => getCampaigns(params),
    staleTime: 30_000,
  });

export const adminNewsletterCampaignDetailOptions = (id?: string) =>
  queryOptions({
    queryKey: newsletterKeys.campaigns.detail(id ?? ""),
    queryFn: () => getCampaign(id!),
    enabled: Boolean(id),
  });

export const adminNewsletterCampaignProgressOptions = (id?: string) =>
  queryOptions({
    queryKey: newsletterKeys.campaigns.progress(id ?? ""),
    queryFn: () => getCampaignProgress(id!),
    enabled: Boolean(id),
  });

export const adminNewsletterSuggestionOptions = () =>
  queryOptions({
    queryKey: newsletterKeys.suggestion(),
    queryFn: () => getCampaignSuggestion(),
    staleTime: 60_000,
  });

// ─── Activity ─────────────────────────────────────────────────────────────────

export const adminActivityLogsOptions = (limit = 100) =>
  queryOptions({
    queryKey: activityKeys.logs(limit),
    queryFn: () => getAdminLogs(limit),
  });
