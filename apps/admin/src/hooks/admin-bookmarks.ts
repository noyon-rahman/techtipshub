/**
 * The admin bookmarks list.
 *
 * useAdminBookmarks({ page?, limit?, searchTerm? })
 *   -> { rows: TAdminBookmark[], meta, isLoading, isFetching, isError, refetch }
 *
 * A bookmark belongs to a member and points at an article, so one row carries
 * both and the screen can open either.
 */
import { adminBookmarksOptions } from "@/queries/admin";
import { readMeta, readRows } from "@/services/admin/shared";
import type { IAdminBookmarksParams, TAdminBookmark } from "@/types/admin.type";
import { useQuery } from "@tanstack/react-query";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";

export const ADMIN_BOOKMARK_PAGE_SIZE = 20;

export const useAdminBookmarks = (
  params: IAdminBookmarksParams = {},
): IAdminList<TAdminBookmark, IAdminListResult<TAdminBookmark>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_BOOKMARK_PAGE_SIZE;
  const normalised: IAdminBookmarksParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
    sort: params.sort || undefined,
    user: params.user || undefined,
    author: params.author || undefined,
  };

  const query = useQuery({
    ...adminBookmarksOptions(normalised),
    select: (raw) => {
      const rows = readRows<TAdminBookmark>(raw);
      return { rows, meta: readMeta(raw, rows.length, page, limit), raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};
