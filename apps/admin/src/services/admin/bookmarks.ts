import axiosInstance from "@/lib/AxiosInstance";
import type { IAdminBookmarksParams } from "@/types/admin.type";
import { cleanFilter, toServiceError } from "./shared";

/**
 * `GET /admin/bookmarks` (Admin).
 *
 * Answers `{ success, data: TAdminBookmark[], meta }`: the saved rows are the
 * bare `data` array and `meta` sits beside it. Throws on failure so the table
 * can show an error state rather than an empty list.
 */
export const getAdminBookmarks = async (params: IAdminBookmarksParams = {}) => {
  try {
    const res = await axiosInstance.get("/admin/bookmarks", {
      params: cleanFilter(params),
    });

    return res.data;
  } catch (error) {
    throw toServiceError(error, "Bookmarks did not load.");
  }
};
