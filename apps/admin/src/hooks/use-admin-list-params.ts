import { useRouter, useRouterState } from "@tanstack/react-router";
import { useCallback, useMemo, useTransition } from "react";

import {
  listDefaults,
  listHref,
  listParam,
  mergeListParams,
  parseListParams,
  resetListParams,
  type IListParam,
  type TListParamInput,
  type TListParamKind,
  type TListSchema,
  type TListValues,
  type TMessageFilter,
} from "@/lib/admin-list-params";

/**
 * An admin list's filters, read from and written to the URL.
 *
 * The query string is the source of truth, not component state: a reload, a
 * bookmark, a shared link and a queue tile all return the same view, and a
 * second widget on the same screen (a header count, a tab strip in a toolbar)
 * reads the same URL by calling this hook with the same schema rather than
 * taking the values as a prop.
 *
 * ```tsx
 * // /articles, as the screen's body. The schema sits at module scope, so it
 * // is the same object on every render. Values are inline and `as const`.
 * import {
 *   ListSelect,
 *   PAGE_SIZE_OPTIONS,
 *   PAGE_SIZES,
 *   useDebouncedTerm,
 * } from "@/components/admin/list-controls";
 * import { listParam, useAdminListParams } from "@/hooks/use-admin-list-params";
 *
 * const ARTICLE_LIST = {
 *   tab: listParam({
 *     values: ["all", "published", "draft"] as const,
 *     default: "all",
 *     resetsPage: true,
 *   }),
 *   searchTerm: listParam({ default: "", resetsPage: true }),
 *   page: listParam({ default: 1 }),
 *   limit: listParam({
 *     default: PAGE_SIZES[0],
 *     allowed: PAGE_SIZES,
 *     resetsPage: true,
 *   }),
 * } as const;
 *
 * function ArticlesBody() {
 *   const filters = useAdminListParams(ARTICLE_LIST);
 *   const articles = useQuery({
 *     queryKey: ["admin", "articles", filters.values],
 *     queryFn: () => getArticlePage(filters.values),
 *   });
 *
 *   return (
 *     <ListSelect
 *       label="Per page"
 *       value={filters.values.limit}
 *       options={PAGE_SIZE_OPTIONS}
 *       onChange={(limit) => filters.set({ limit: Number(limit) })}
 *     />
 *   );
 * }
 * ```
 *
 * The debounce stays in the screen; the hook takes the settled term. Ref the
 * setter (not the whole hook) so a URL change does not restart the timer.
 *
 * Setters use `router.navigate` with `replace` inside a transition: a tab or a
 * page click is a view change, not a place to return to, so it must not fill
 * the browser's history. Picking eleven pages in a row would otherwise cost
 * eleven presses of Back, and the entry the reader came from would sit behind
 * all of them. The URL stays the source of truth for a fresh load, a bookmark
 * and a shared link, so there is no push variant. The consequence to know:
 * Back leaves the screen rather than undoing one tab click.
 *
 * The address is built in full and handed to `navigate` as `href`, because the
 * schema is a runtime object: a screen's params are not part of the route's
 * static search type, and the engine already validated every value it wrote.
 * `location.searchStr` is the router's raw query string, so keys the schema
 * does not own (a deep link to one row, a future param) survive untouched.
 */
export const useAdminListParams = <S extends TListSchema>(schema: S) => {
  const router = useRouter();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const searchStr = useRouterState({
    select: (state) => state.location.searchStr,
  });
  const [isPending, startTransition] = useTransition();

  const read = useMemo(
    () => parseListParams(schema, new URLSearchParams(searchStr)),
    [schema, searchStr],
  );

  const go = useCallback(
    (params: URLSearchParams) => {
      startTransition(() => {
        void router.navigate({
          href: listHref(pathname, params),
          replace: true,
          resetScroll: false,
        });
      });
    },
    [router, pathname],
  );

  const set = useCallback(
    (update: Partial<TListValues<S>>) => {
      go(mergeListParams(schema, new URLSearchParams(searchStr), update));
    },
    [go, schema, searchStr],
  );

  const reset = useCallback(() => {
    go(resetListParams(schema, new URLSearchParams(searchStr)));
  }, [go, schema, searchStr]);

  return { values: read, set, reset, isPending };
};

/**
 * The schema helpers and the defaults, re-exported so a screen imports them
 * from one place. Both are pure and stay usable outside a component.
 */
export { listDefaults, listParam };
export type {
  IListParam,
  TListParamInput,
  TListParamKind,
  TListSchema,
  TListValues,
  TMessageFilter,
};
