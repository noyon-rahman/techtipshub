import { createRouter } from "@tanstack/react-router";
import { setUnauthorizedHandler } from "@/lib/api";
import { sessionKey } from "@/lib/session";
import { queryClient } from "@/providers/app-providers";
import { routeTree } from "./routeTree.gen";
import { RouteError, RouteNotFound, RouteSpinner } from "@/components/kit";

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingMs: 200,
  defaultPendingComponent: RouteSpinner,
  defaultErrorComponent: RouteError,
  defaultNotFoundComponent: RouteNotFound,
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

/*
 * A 401 from the API ends here rather than at a screen: the session it was
 * sent with is gone, so the answer is the sign-in page, carrying the address
 * the admin was on. The API stays the only authority on whether a session is
 * still good; this only reacts to its answer.
 */
setUnauthorizedHandler(() => {
  queryClient.removeQueries({ queryKey: sessionKey });
  void router.navigate({
    to: "/login",
    search: { redirect: router.state.location.href },
  });
});
