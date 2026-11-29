import { createFileRoute } from "@tanstack/react-router";
import ProfileScreen from "@/components/screens/profile-screen";

/**
 * The signed-in admin's profile.
 *
 * No search params: the screen is one account's page, and every answer it
 * shows comes from the session rather than from the address.
 */
export const Route = createFileRoute("/_shell/profile")({
  component: ProfileScreen,
});
