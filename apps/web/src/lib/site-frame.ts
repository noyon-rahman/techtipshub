/**
 * Screens inside the main layout that keep their own frame instead of the
 * site's two rails.
 *
 * The unsubscribe screen is read without the index, and a member's follower
 * lists have the member card. The account area and the editor have their own
 * layouts entirely.
 */
const barePrefixes = ["/unsubscribe"];

export const isBareSitePath = (pathname: string | null) => {
  if (!pathname) return false;

  return (
    barePrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ) || pathname.startsWith("/@")
  );
};
