import ProfileOwnPage from "@/components/modules/profile/profile-own";
import ProfileHeader from "@/components/modules/profile/profile-header";
import {
  manageBlogsPath,
  publicProfilePath,
  writeBlogPath,
} from "@/lib/blog-routes";
import ButtonLink from "@/components/ui/button-link";
import Container from "@/components/ui/container";
import ProfileShareDropdown from "@/components/ui/profile-share-dropdown";
import { getProfileInfo } from "@/services/auth";
import { getBlogsByUserId } from "@/services/blog";
import { IUser } from "@/types";
import { Metadata } from "next";
import { BiSupport } from "react-icons/bi";

export async function generateMetadata(): Promise<Metadata> {
  const profileData = await getProfileInfo().catch(() => null);
  const { fullName } = (profileData?.data as IUser) ?? {};

  if (!fullName) {
    return { title: "Your profile" };
  }

  return {
    title: `${fullName}'s Profile`,
    description: `Explore ${fullName}'s profile on TechTipsHub - their articles, activity and links.`,
  };
}

/**
 * The signed-in member's own profile, at `/profile`.
 *
 * It is the profile page and the place its details are edited: "Edit profile"
 * turns the identity block into a form and opens the fields a reader never
 * sees (phone, birth date) below it. One screen, so a member always edits the
 * page they are looking at instead of a settings screen that mirrors it.
 *
 * The address carries no handle. Who this is comes from the session, and the
 * public page a reader or a search engine sees is `/users/<handle>`. A handle
 * in the account area would go stale the moment it changed, and the page shows
 * it anyway.
 */
const DynamicProfilePage = async () => {
  const profileData = await getProfileInfo().catch(() => null);
  const user = (profileData?.data as IUser) ?? undefined;

  if (!profileData?.success || !user?._id) {
    return (
      <section className="py-16 lg:py-24">
        <Container>
          <div className="mx-auto max-w-md text-center">
            <h1 className="text-2xl font-bold tracking-tight">
              We could not load your profile
            </h1>
            <p className="mt-2 text-default-600">
              {profileData?.message ||
                "Something went wrong while loading your account. Try again in a moment."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/login" radius="lg" color="primary">
                Sign in again
              </ButtonLink>
              <ButtonLink
                href="/contact"
                radius="lg"
                variant="bordered"
                startContent={<BiSupport />}
              >
                Contact support
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  // The articles themselves live at "Manage articles" (`/profile/blogs`); the
  // profile only states how many there are, so one row is enough to read the
  // total. Unknown stays unknown: the header leaves the count out.
  const blogsData = await getBlogsByUserId(user._id, {
    limit: "1",
    page: "1",
  }).catch(() => null);
  const total = Number(blogsData?.meta?.total);
  const totalBlogs = Number.isFinite(total) ? total : undefined;

  return (
    <section className="py-10 lg:py-14">
      <Container>
        <div>
          <ProfileHeader
            user={user}
            blogCount={totalBlogs}
            blogsHref={manageBlogsPath}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <ButtonLink
                  href={manageBlogsPath}
                  radius="lg"
                  variant="bordered"
                >
                  Manage articles
                </ButtonLink>
                <ButtonLink href={writeBlogPath} radius="lg" color="primary">
                  Write a new blog
                </ButtonLink>
                <ProfileShareDropdown
                  profileUrl={publicProfilePath(user.username)}
                />
              </div>
            }
          />

          {/* The editor owns the "Edit profile" button and the form it opens.
              Keyed by the stored timestamp so a save remounts it with the
              values the API now holds. */}
          <ProfileOwnPage key={user.updatedAt ?? "profile"} user={user} />
        </div>
      </Container>
    </section>
  );
};

export default DynamicProfilePage;
