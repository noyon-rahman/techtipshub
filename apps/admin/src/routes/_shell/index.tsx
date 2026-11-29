import { createFileRoute, redirect } from "@tanstack/react-router";

/** The app has no landing screen of its own: the dashboard is the entry point. */
export const Route = createFileRoute("/_shell/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
