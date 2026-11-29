import axiosInstance from "@/lib/AxiosInstance";
import type { IBlog } from "@/types";

export interface IUserBlogsPage {
  result: IBlog[];
  total: number;
}

export const getAdminBlogsByUserId = async (
  userId: string,
  params: { page?: number; limit?: number } = {},
): Promise<IUserBlogsPage | undefined> => {
  try {
    const res = await axiosInstance.get(`/blogs/users/${userId}`, { params });
    const payload = res.data;

    if (payload?.success === false || !Array.isArray(payload?.data)) {
      return undefined;
    }

    return {
      result: payload.data as IBlog[],
      total: Number.isFinite(Number(payload?.meta?.total))
        ? Number(payload.meta.total)
        : payload.data.length,
    };
  } catch {
    return undefined;
  }
};
