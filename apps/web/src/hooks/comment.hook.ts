"use client";

import {
  commentOnBlog,
  deleteCommentByUser,
  updateCommentByUser,
} from "@/services/blog";
import {
  getCommentReplies,
  getCommentThread,
  getLikedCommentIds,
  toggleCommentLike,
  type ICommentPage,
} from "@/services/comment";
import type { IComment, TCommentSort } from "@techtipshub/shared";
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@/lib/toast";

type TPages = InfiniteData<ICommentPage, number>;

export const commentKeys = {
  thread: (blogId: string, sort?: TCommentSort) =>
    sort ? ["COMMENTS", blogId, sort] : ["COMMENTS", blogId],
  replies: (rootId?: string) =>
    rootId ? ["COMMENT_REPLIES", rootId] : ["COMMENT_REPLIES"],
  liked: (blogId: string) => ["COMMENT_LIKES", blogId],
};

const nextPage = (last: ICommentPage) => {
  const meta = last.meta;
  if (!meta) return undefined;
  return meta.page < meta.totalPages ? meta.page + 1 : undefined;
};

const unwrap = <T>(
  body: { success: boolean; data?: T; message?: string },
  fallback: string,
) => {
  if (!body?.success || body.data === undefined) {
    throw new Error(body?.message || fallback);
  }
  return body.data;
};

/**
 * Run `fn` over every cached copy of the comments: each sort of the thread and
 * every loaded reply list. Returning `null` drops the comment.
 */
const mapCachedComments = (
  queryClient: QueryClient,
  blogId: string,
  fn: (comment: IComment) => IComment | null,
) => {
  const apply = (data: TPages | undefined) =>
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        result: page.result
          .map(fn)
          .filter((comment): comment is IComment => comment !== null),
      })),
    };

  queryClient.setQueriesData<TPages>(
    { queryKey: commentKeys.thread(blogId) },
    apply,
  );
  queryClient.setQueriesData<TPages>(
    { queryKey: commentKeys.replies() },
    apply,
  );
};

/**
 * The article's top-level comments for one sort order.
 *
 * The server-rendered first page seeds the oldest-first view, so the thread is
 * in the HTML for readers and crawlers; it is refetched once on mount because
 * that page may come from a cache that predates the latest comment.
 */
export const useCommentThread = (
  blogId: string,
  sort: TCommentSort,
  initial?: IComment[],
) =>
  useInfiniteQuery({
    queryKey: commentKeys.thread(blogId, sort),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await getCommentThread(blogId, sort, pageParam),
        "The comments could not be loaded.",
      ),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    initialData:
      sort === "oldest" && initial
        ? { pages: [{ result: initial }], pageParams: [1] }
        : undefined,
    initialDataUpdatedAt: 0,
    staleTime: 30 * 1000,
  });

export const useCommentReplies = (rootId: string, enabled: boolean) =>
  useInfiniteQuery({
    queryKey: commentKeys.replies(rootId),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await getCommentReplies(rootId, pageParam),
        "The replies could not be loaded.",
      ),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    enabled,
    staleTime: 30 * 1000,
  });

export const useLikedComments = (blogId: string, enabled: boolean) =>
  useQuery({
    queryKey: commentKeys.liked(blogId),
    queryFn: async () =>
      new Set(
        unwrap(await getLikedCommentIds(blogId), "Likes could not be loaded."),
      ),
    enabled,
    staleTime: 60 * 1000,
  });

export const useToggleCommentLike = (blogId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["COMMENT_LIKE", blogId],
    mutationFn: async (comment: IComment) =>
      unwrap(
        await toggleCommentLike(comment._id),
        "That like was not saved.",
      ),
    // Flip the heart at once; the answer below settles the count.
    onMutate: async (comment) => {
      const key = commentKeys.liked(blogId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Set<string>>(key);
      const wasLiked = previous?.has(comment._id) ?? false;

      const next = new Set(previous);
      if (wasLiked) next.delete(comment._id);
      else next.add(comment._id);
      queryClient.setQueryData(key, next);

      mapCachedComments(queryClient, blogId, (row) =>
        row._id === comment._id
          ? { ...row, likes: Math.max(0, (row.likes ?? 0) + (wasLiked ? -1 : 1)) }
          : row,
      );

      return { previous, likes: comment.likes ?? 0 };
    },
    onError: (error, comment, context) => {
      queryClient.setQueryData(commentKeys.liked(blogId), context?.previous);
      mapCachedComments(queryClient, blogId, (row) =>
        row._id === comment._id ? { ...row, likes: context?.likes } : row,
      );
      toast.error(error.message, { id: "comment-like" });
    },
    onSuccess: (result, comment) => {
      mapCachedComments(queryClient, blogId, (row) =>
        row._id === comment._id ? { ...row, likes: result.likes } : row,
      );
    },
  });
};

export interface IPostCommentInput {
  content: string;
  files: File[];
  /** The comment being answered; the API files it under its thread. */
  parent?: string;
}

export const usePostComment = (blogId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["COMMENT_POST", blogId],
    mutationFn: async ({ content, files, parent }: IPostCommentInput) => {
      const formData = new FormData();
      formData.append("data", JSON.stringify({ content, parent }));
      files.forEach((file) => formData.append("images", file));

      return unwrap<IComment>(
        await commentOnBlog(blogId, formData),
        "Your comment was not posted.",
      );
    },
    onSuccess: (comment) => {
      const rootId = comment.parent ?? undefined;

      if (rootId) {
        queryClient.setQueryData<TPages>(commentKeys.replies(rootId), (data) => {
          if (!data) return data;
          const pages = [...data.pages];
          const last = pages[pages.length - 1];
          pages[pages.length - 1] = {
            ...last,
            result: [...last.result, comment],
          };
          return { ...data, pages };
        });
        mapCachedComments(queryClient, blogId, (row) =>
          row._id === rootId
            ? { ...row, replyCount: (row.replyCount ?? 0) + 1 }
            : row,
        );
        return;
      }

      // A new comment goes to the top of every loaded sort, where its writer
      // is looking, instead of to a page they may not have opened.
      queryClient.setQueriesData<TPages>(
        { queryKey: commentKeys.thread(blogId) },
        (data) => {
          if (!data) return data;
          const [first, ...rest] = data.pages;
          return {
            ...data,
            pages: [
              {
                ...first,
                result: [comment, ...first.result],
                meta: first.meta && {
                  ...first.meta,
                  total: first.meta.total + 1,
                },
              },
              ...rest,
            ],
          };
        },
      );
    },
    onError: (error) => {
      toast.error(error.message, { id: "comment-post" });
    },
  });
};

export const useEditComment = (blogId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["COMMENT_EDIT", blogId],
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const formData = new FormData();
      formData.append("data", JSON.stringify({ content }));
      return unwrap<IComment>(
        await updateCommentByUser(id, formData),
        "Your edit was not saved.",
      );
    },
    onSuccess: (updated) => {
      mapCachedComments(queryClient, blogId, (row) =>
        row._id === updated._id
          ? {
              ...row,
              content: updated.content,
              images: updated.images,
              editedAt: updated.editedAt,
            }
          : row,
      );
    },
    onError: (error) => {
      toast.error(error.message, { id: "comment-edit" });
    },
  });
};

export const useDeleteComment = (blogId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["COMMENT_DELETE", blogId],
    mutationFn: async (comment: IComment) => {
      unwrap(
        await deleteCommentByUser(comment._id),
        "The comment was not deleted.",
      );
      return comment;
    },
    onSuccess: (comment) => {
      mapCachedComments(queryClient, blogId, (row) => {
        if (row._id === comment._id) return null;
        if (comment.parent && row._id === comment.parent) {
          return { ...row, replyCount: Math.max(0, (row.replyCount ?? 0) - 1) };
        }
        return row;
      });
      if (!comment.parent) {
        queryClient.removeQueries({
          queryKey: commentKeys.replies(comment._id),
        });
      }
      toast.success("Comment deleted.", { id: "comment-delete" });
    },
    onError: (error) => {
      toast.error(error.message, { id: "comment-delete" });
    },
  });
};
