import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";

export interface RouterContext {
  queryClient: QueryClient;
}

/**
 * Root of the admin app. The shell (rail, top bar, gate) lives in `_shell`, so
 * the sign-in screen can render without any of it.
 *
 * `createRootRouteWithContext` types the router context so loaders in every
 * child route can call `context.queryClient.ensureQueryData(...)` with full
 * type inference.
 */
export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
});
