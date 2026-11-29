import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
} from "@tanstack/react-router";
import AdminSidebar from "@/components/shell/sidebar";
import AdminTopbar from "@/components/shell/topbar";
import { AdminShellProvider } from "@/components/shell/admin-shell";
import { AdminRailFrame } from "@/components/shell/admin-rail-frame";
import UserProvider from "@/context/user.provider";
import { isAdmin, sessionQueryOptions } from "@/lib/session";

/**
 * The gate.
 *
 * Every screen under this layout is an admin screen, so the check runs here,
 * once, before any of them renders. `proxy.ts` used to hold this for the web
 * app's `/admin` prefix; in this app the whole bundle is the admin area, which
 * is why the gate is on the layout rather than on a path.
 *
 * The role check is not redundant with the API's `auth(ADMIN)`: the API is the
 * real gate, and this only stops an admin shell flashing for a member who
 * happens to hold a valid session.
 */
export const Route = createFileRoute("/_shell")({
  beforeLoad: async ({ context: { queryClient }, location }) => {
    const user = await queryClient.fetchQuery(sessionQueryOptions());

    if (!user) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname },
      });
    }

    if (!isAdmin(user)) {
      throw redirect({ to: "/login", search: { reason: "not-admin" } });
    }

    return { user };
  },
  component: ShellLayout,
});

/**
 * The shell, ported from the web app's admin layout.
 *
 * The rail is painted out of the flow (`fixed`, own full viewport height). The
 * `AdminRailFrame` wrapper reserves the rail's width on the content column, so
 * the rail cannot drift while the page scrolls and it never depends on the
 * height of its parent. The rail body scrolls its own nav when the viewport is
 * short.
 *
 * The page keeps the site's warm paper; the white belongs to the cards on it.
 * Panels, stat tiles and toolbar fields take `content1`, which is white in the
 * light theme and the raised charcoal step in the dark one.
 *
 * The column is at least a viewport tall, which is what puts the sign-off
 * footer on the fold of a short page: `main` grows to fill, so the rule lands
 * at the same height on every screen no matter how much content sits above
 * it.
 */
function ShellLayout() {
  const { user } = Route.useRouteContext();

  return (
    <UserProvider initialUser={user}>
      <AdminShellProvider>
        <AdminRailFrame>
          <a
            href="#admin-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-[6px] focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
          >
            Skip to admin content
          </a>

          <AdminSidebar />

          <div className="flex min-h-dvh min-w-0 flex-col lg:p-2 lg:pl-0">
            <div className="flex min-h-dvh min-w-0 flex-1 flex-col overflow-x-clip bg-admin-paper lg:min-h-[calc(100dvh-1rem)] lg:rounded-2xl lg:border lg:border-default/60 lg:shadow-[0_1px_3px_rgba(20,19,21,0.05)] dark:lg:shadow-none">
              <AdminTopbar />

              <main
                id="admin-content"
                tabIndex={-1}
                className="w-full min-w-0 flex-1 px-4 pb-14 pt-5 focus:outline-none sm:px-6 lg:px-7 lg:pt-6"
              >
                <div className="w-full min-w-0">
                  <Outlet />
                </div>
              </main>

              <footer className="border-t border-default/60 px-4 py-3.5 sm:px-6 lg:px-7">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-default-600">
                  <span>TechTipsHub admin</span>
                  <span>
                    Every change is recorded in the{" "}
                    <Link
                      to="/activity"
                      search={{ page: 1, limit: 20 }}
                      className="rounded-sm underline decoration-default-300 underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      activity log
                    </Link>
                    .
                  </span>
                </div>
              </footer>
            </div>
          </div>
        </AdminRailFrame>
      </AdminShellProvider>
    </UserProvider>
  );
}
