import { getAdminBlogsByUserId } from "@/services/blog/admin";
import type { IBlog } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { memberKeys } from "@/queries/keys";

export const MEMBER_ARTICLE_LIMIT = 8;

interface IArticlesResult {
  result: IBlog[];
  total: number;
  /** Distinguishes "the request failed" from "this member wrote none". */
  failed: boolean;
}

export const useMemberArticles = (memberId?: string) =>
  useQuery<IArticlesResult>({
    queryKey: memberId ? memberKeys.articles(memberId) : memberKeys.articles(""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const page = await getAdminBlogsByUserId(memberId!, {
        page: 1,
        limit: MEMBER_ARTICLE_LIMIT,
      });

      return page
        ? { result: page.result, total: page.total, failed: false }
        : { result: [], total: 0, failed: true };
    },
  });

export type TMemberArticle = IBlog;
