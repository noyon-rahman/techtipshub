import {
  useRouter as useTanstackRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useMemo } from "react";
import { toAppHref } from "@/lib/route-map";

/**
 * `next/navigation` for the screens ported from the site.
 *
 * The same four hooks, backed by TanStack Router. Every address goes through
 * `toAppHref`, so a screen that pushes `/admin/manage-blogs` lands on
 * `/articles`, and an address on the public site leaves the app.
 */

interface INavigateOptions {
  scroll?: boolean;
}

export const useRouter = () => {
  const router = useTanstackRouter();

  return useMemo(() => {
    const go = (raw: string, replace: boolean, options?: INavigateOptions) => {
      const { href, internal } = toAppHref(raw);

      if (!internal) {
        if (replace) window.location.replace(href);
        else window.location.assign(href);
        return;
      }

      void router.navigate({
        href,
        replace,
        resetScroll: options?.scroll ?? true,
      });
    };

    return {
      push: (href: string, options?: INavigateOptions) =>
        go(href, false, options),
      replace: (href: string, options?: INavigateOptions) =>
        go(href, true, options),
      back: () => router.history.back(),
      forward: () => router.history.forward(),
      /** Data here lives in the query cache, so a refresh re-runs loaders. */
      refresh: () => void router.invalidate(),
      prefetch: (_href: string) => undefined,
    };
  }, [router]);
};

export const usePathname = () =>
  useRouterState({ select: (state) => state.location.pathname });

/** A read-only view of the current query string, like Next's. */
export const useSearchParams = () => {
  const searchStr = useRouterState({
    select: (state) => state.location.searchStr,
  });

  return useMemo(() => new URLSearchParams(searchStr), [searchStr]);
};

export const useParams = <
  T extends Record<string, string> = Record<string, string>,
>(): T => {
  const router = useTanstackRouter();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const matches = (router.state as any).matches as Array<{ params: Record<string, string> }>;
  return (matches?.at(-1)?.params ?? {}) as T;
};

export type ReadonlyURLSearchParams = URLSearchParams;
