import axiosInstance from "@/lib/AxiosInstance";
import type { IBlog } from "@/types";

export interface IMemberBookmarksPage {
  result: IBlog[];
  total: number;
}

export const getMemberBookmarks = async (
  userId: string,
  params: { page?: number; limit?: number } = {},
): Promise<IMemberBookmarksPage | undefined> => {
  try {
    const res = await axiosInstance.get(`/admin/users/${userId}/bookmarks`, {
      params,
    });
    const payload = res.data;

    if (payload?.success === false || !Array.isArray(payload?.data)) {
      return undefined;
    }

    const result: IBlog[] = (payload.data as Array<{ post: IBlog }>)
      .map((item) => item.post)
      .filter(Boolean);

    return {
      result,
      total: Number.isFinite(Number(payload?.meta?.total))
        ? Number(payload.meta.total)
        : result.length,
    };
  } catch {
    return undefined;
  }
};
