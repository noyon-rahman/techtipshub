"use server";

import axiosInstance from "@/lib/AxiosInstance";
import type { TLegacyBody } from "@/lib/api-contract";
import type {
  IComment,
  ICommentLikeResult,
  TCommentSort,
} from "@techtipshub/shared";

export interface ICommentPage {
  result: IComment[];
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

const failure = (err: any) =>
  err?.response?.data ?? { success: false, message: err?.message };

const asPage = (body: TLegacyBody<IComment[]> & { meta?: any }) => ({
  ...body,
  data: { result: body?.data ?? [], meta: body?.meta } as ICommentPage,
});

/** One page of an article's top-level comments. */
export const getCommentThread = async (
  blogId: string,
  sort: TCommentSort,
  page: number,
): Promise<TLegacyBody<ICommentPage>> => {
  try {
    const res = await axiosInstance.get(`/blogs/${blogId}/comments`, {
      params: { sort, page, limit: 20 },
    });
    return asPage(res.data);
  } catch (err: any) {
    return failure(err);
  }
};

/** One page of the replies under a top-level comment. */
export const getCommentReplies = async (
  commentId: string,
  page: number,
): Promise<TLegacyBody<ICommentPage>> => {
  try {
    const res = await axiosInstance.get(`/comments/${commentId}/replies`, {
      params: { page, limit: 20 },
    });
    return asPage(res.data);
  } catch (err: any) {
    return failure(err);
  }
};

/** Ids of the comments on this article the signed-in member has liked. */
export const getLikedCommentIds = async (
  blogId: string,
): Promise<TLegacyBody<string[]>> => {
  try {
    const res = await axiosInstance.get(`/blogs/${blogId}/comments/liked`);
    return res.data;
  } catch (err: any) {
    return failure(err);
  }
};

/**
 * Like or unlike. The article page cache is left alone: a like count on a
 * cached page being a minute old costs nothing, and the thread refetches it.
 */
export const toggleCommentLike = async (
  commentId: string,
): Promise<TLegacyBody<ICommentLikeResult>> => {
  try {
    const res = await axiosInstance.post(`/comments/${commentId}/like`);
    return res.data;
  } catch (err: any) {
    return failure(err);
  }
};
