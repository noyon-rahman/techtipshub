import { getMemberBookmarks } from "@/services/bookmark";
import type { IBlog } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { memberKeys } from "@/queries/keys";

export const MEMBER_BOOKMARK_LIMIT = 8;

interface IBookmarksResult {
  result: IBlog[];
  total: number;
  failed: boolean;
}

export const useMemberBookmarks = (memberId?: string) =>
  useQuery<IBookmarksResult>({
    queryKey: memberId
      ? memberKeys.bookmarks(memberId)
      : memberKeys.bookmarks(""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const page = await getMemberBookmarks(memberId!, {
        page: 1,
        limit: MEMBER_BOOKMARK_LIMIT,
      });

      return page
        ? { result: page.result, total: page.total, failed: false }
        : { result: [], total: 0, failed: true };
    },
  });
