/**
 * Comment moderation hooks.
 *
 * useAdminComments({ page?, limit?, searchTerm?, within?: "24h" | "7d" | "all" })
 *   -> { data: <API envelope>, rows: TAdminComment[], meta, isLoading,
 *        isFetching, isError, refetch }
 *
 * useCommentCounts() -> data: { total, last24h, last7d } (isError on failure)
 * useLatestComments() -> the dashboard's recent-comment strip
 *
 * useDeleteAdminComment() -> mutate({ commentId, onDeleted? })
 */
import {
  deleteCommentsPermanently,
  getCommentCounts,
  getLatestComments,
  getTrashedComments,
  readCommentPage,
} from "@/services/admin/comments";
import { readRows } from "@/services/admin/shared";
import { deleteCommentAsAdmin } from "@/services/blog";
import type { IAdminCommentsParams, TAdminComment } from "@/types/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import { adminCommentsOptions } from "@/queries/admin";
import { commentKeys, trashKeys } from "@/queries/keys";

export const ADMIN_COMMENT_PAGE_SIZE = 20;

export type TAdminCommentsParams = IAdminCommentsParams;

export const useAdminComments = (
  params: TAdminCommentsParams = {},
): IAdminList<TAdminComment, IAdminListResult<TAdminComment>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_COMMENT_PAGE_SIZE;
  const within = params.within ?? "all";
  const normalised: TAdminCommentsParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
    within,
    sort: params.sort || undefined,
  };

  const query = useQuery({
    ...adminCommentsOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readCommentPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};

export const useCommentCounts = () =>
  useQuery({
    queryKey: commentKeys.counts(),
    queryFn: () => getCommentCounts(),
    staleTime: 30_000,
  });

export const useLatestComments = () =>
  useQuery({
    queryKey: commentKeys.latest(),
    queryFn: () => getLatestComments(10),
    staleTime: 30_000,
  });

export const useDeleteAdminComment = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { commentId: string; onDeleted?: () => void }>(
    {
      mutationKey: ["ADMIN_DELETE_COMMENT"],
      mutationFn: async ({ commentId }) =>
        await deleteCommentAsAdmin(commentId),
      onSuccess: (data, variables) => {
        if (data?.success === false) {
          toast.error(data?.message || "The comment could not be deleted.", {
            id: "admin-delete-comment",
          });
          return;
        }

        toast.success(data?.message || "Comment moved to Trash", {
          id: "admin-delete-comment",
        });

        queryClient.invalidateQueries({ queryKey: commentKeys.lists() });
        queryClient.invalidateQueries({ queryKey: commentKeys.counts() });
        queryClient.invalidateQueries({ queryKey: commentKeys.latest() });
        variables.onDeleted?.();
      },
      onError: (error) => {
        toast.error(error?.message || "The comment could not be deleted.", {
          id: "admin-delete-comment",
        });
      },
    },
  );
};

export const useDeleteAdminCommentsInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["ADMIN_DELETE_COMMENTS_BULK"],
    mutationFn: async (ids) => {
      let moved = 0;

      for (const id of ids) {
        try {
          await deleteCommentAsAdmin(id);
          moved += 1;
        } catch {
          throw new Error(
            `${moved} ${moved === 1 ? "comment" : "comments"} moved to Trash, then the next one failed. Reload to see what is left.`,
          );
        }
      }

      return moved;
    },
    onSuccess: (moved) => {
      toast.success(
        `${moved} ${moved === 1 ? "comment" : "comments"} moved to Trash.`,
        { id: "admin-delete-comments-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: commentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: commentKeys.counts() });
      queryClient.invalidateQueries({ queryKey: commentKeys.latest() });
      queryClient.invalidateQueries({ queryKey: trashKeys.comments.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "admin-delete-comments-bulk" });

      queryClient.invalidateQueries({ queryKey: commentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: commentKeys.counts() });
      queryClient.invalidateQueries({ queryKey: trashKeys.comments.all() });
    },
  });
};

export const useTrashedComments = () => {
  const query = useQuery({
    queryKey: trashKeys.comments.list(),
    queryFn: () => getTrashedComments(),
    staleTime: 30_000,
  });

  return {
    rows: readRows<TAdminComment>(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};

/** Erases removed comments for good, one id or a picked selection. */
export const useDeleteCommentsPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string | string[]>({
    mutationKey: ["ADMIN_DELETE_COMMENTS_PERMANENT"],
    mutationFn: async (ids) =>
      await deleteCommentsPermanently(Array.isArray(ids) ? ids : [ids]),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "comment" : "comments"} deleted for good.`,
        { id: "admin-delete-comments-permanent" },
      );

      queryClient.invalidateQueries({ queryKey: trashKeys.comments.all() });
      queryClient.invalidateQueries({ queryKey: commentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: commentKeys.counts() });
      queryClient.invalidateQueries({ queryKey: commentKeys.latest() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "admin-delete-comments-permanent" });
    },
  });
};
