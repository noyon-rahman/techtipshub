import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createAdminArticle,
  getAdminArticle,
  getCategoryList,
  searchActiveMembers,
  updateAdminArticle,
} from "@/services/composer";

/**
 * The queries and mutations the composer and the editor share.
 *
 * They live with the screens rather than in `src/hooks` because they are one
 * surface's own state: the category list a picker shows, the member search the
 * byline field runs, and the two writes.
 */

export const CATEGORY_LIST_KEY = ["COMPOSER_CATEGORIES"] as const;
export const MEMBER_SEARCH_KEY = ["COMPOSER_MEMBERS"] as const;

/** Long enough that an author moving between fields does not refetch. */
const CATEGORY_STALE_MS = 5 * 60 * 1000;

/**
 * The category list an author picks from.
 *
 * The query fails fast (`retry: 0`) so the field can say the list did not load
 * and offer a retry, instead of holding a spinner through three backoff waits.
 */
export const useCategoryList = () => {
  const query = useQuery({
    queryKey: CATEGORY_LIST_KEY,
    queryFn: getCategoryList,
    staleTime: CATEGORY_STALE_MS,
    retry: 0,
  });

  return {
    categories: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
};

/**
 * Active members matching a phrase, searched on the server.
 *
 * Paging is the API's, so the search is a request rather than a filter: typing
 * a name finds a member on page 40 as easily as one on page 1.
 */
export const useMemberSearch = ({
  limit,
  searchTerm,
}: {
  limit: number;
  searchTerm?: string;
}) => {
  const query = useQuery({
    queryKey: [...MEMBER_SEARCH_KEY, limit, searchTerm ?? ""],
    queryFn: () => searchActiveMembers({ limit, searchTerm }),
    placeholderData: keepPreviousData,
  });

  return {
    rows: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
};

export type TMemberSearch = ReturnType<typeof useMemberSearch>;

/** One article, read through the admin route so it does not count a view. */
export const useAdminArticle = (id: string) =>
  useQuery({
    queryKey: ["admin", "article", id],
    queryFn: () => getAdminArticle(id),
    retry: 0,
  });

/**
 * The writes.
 *
 * A save changes the article list and the dashboard's counts, so both are
 * refreshed once the answer lands; the screen owns the toast, because it is
 * the one that knows whether the save was a publish, a draft or an update.
 */
const useInvalidateAfterWrite = () => {
  const queryClient = useQueryClient();

  return async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "articles"] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
  };
};

export const useCreateAdminArticle = () => {
  const invalidate = useInvalidateAfterWrite();

  return useMutation({
    mutationFn: createAdminArticle,
    onSuccess: async () => {
      await invalidate();
    },
  });
};

export const useUpdateAdminArticle = () => {
  const invalidate = useInvalidateAfterWrite();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminArticle,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "article", result.data._id],
      });
      await invalidate();
    },
  });
};
