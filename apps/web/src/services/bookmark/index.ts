"use server";

import axiosInstance from "@/lib/AxiosInstance";
import envConfig from "@/config/env.config";
import { legacyResponse } from "@/lib/api-contract";
import type { TLegacyBody } from "@/lib/api-contract";
import { getAccessToken } from "@/lib/fetch-with-auth";

export interface IBookmarkStatus {
  bookmarked: boolean;
}

/** Toggle a bookmark on/off. Returns the new bookmarked state. */
export const toggleBookmark = async (
  blogId: string,
): Promise<TLegacyBody<IBookmarkStatus>> => {
  try {
    const res = await axiosInstance.put(`/blogs/${blogId}/bookmark`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

/** Whether the signed-in reader has bookmarked an article. */
export const getBookmarkStatus = async (
  blogId: string,
): Promise<TLegacyBody<IBookmarkStatus>> => {
  try {
    const res = await axiosInstance.get(`/blogs/${blogId}/bookmark-status`);
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

/** The signed-in reader's bookmark list, paginated. */
export const getMyBookmarks = async (
  params?: Record<string, string | undefined>,
): Promise<TLegacyBody<unknown[]>> => {
  try {
    const url = new URL(`${envConfig.baseApi}/blogs/my-bookmarks`);

    if (params) {
      Object.keys(params).forEach((key) => {
        const value = params[key];
        if (value !== undefined) {
          url.searchParams.append(key, value);
        }
      });
    }

    const accessToken = await getAccessToken();

    const res = await fetch(url.toString(), {
      cache: "no-store",
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });

    const data = await legacyResponse<unknown[]>(res);

    if (!res.ok || !Array.isArray(data?.data)) {
      return { ...data, success: false, data: [] as unknown[] };
    }

    return data;
  } catch (err: any) {
    return { success: false, data: [] as unknown[], message: err?.message };
  }
};
