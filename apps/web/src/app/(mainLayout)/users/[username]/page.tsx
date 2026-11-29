import { AdSlot } from "@/components/adsense";
import ProfileHeader from "@/components/modules/profile/profile-header";
import { NavbarTitle } from "@/components/shared/navbar/navbar-title";
import ProfileArticleList from "@/components/modules/profile/profile-article-list";
import ButtonLink from "@/components/ui/button-link";
import Container from "@/components/ui/container";
import FollowUnFollowButton from "@/components/ui/follow-unfollow-button";
import ProfileShareDropdown from "@/components/ui/profile-share-dropdown";
import { getBlogsByUserId } from "@/services/blog";
import { getUserByUsername } from "@/services/user";
import JsonLd, { breadcrumbLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { absoluteUrl } from "@/lib/seo";
import { allBlogsForBuild } from "@/lib/blog-index";
import { publicProfilePath } from "@/lib/blog-routes";
import { redirectRetiredHandle } from "@/lib/profile-redirect";
import { normaliseRouteUsername } from "@/utils/username";
import { IBlog, IUser } from "@/types";
import { Metadata } from "next";
import { BiSupport } from "react-icons/bi";

/** Articles requested on the first paint; the rest load a page at a time. */
const PROFILE_PAGE_SIZE = 8;

type Props = {
  params: Promise<{ username: string }>;
};

const usernameFromRoute = normaliseRouteUsername;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username: routeUsername } = await params;
  const actualUsername = usernameFromRoute(routeUsername);
  const data = await getUserByUsername(actualUsername).catch(() => null);
  const { fullName, profilePicture } = (data?.data as IUser) ?? {};

  if (!fullName) {
    return { title: "Member not found" };
  }

  return {
    title: `${fullName} (@${actualUsername})`,
    description: `Read articles by ${fullName} on TechTipsHub - tutorials and field notes from the tech community.`,
    alternates: { canonical: `/users/${actualUsername}` },
    openGraph: {
      title: `${fullName} (@${actualUsername})`,
      description: `Read articles by ${fullName} on TechTipsHub.`,
      url: `/users/${actualUsername}`,
      images: profilePicture
        ? [{ url: profilePicture, alt: fullName }]
        : [
            {
              url: "/brand/og-image.png",
              width: 1200,
              height: 630,
              alt: siteConfig.name,
            },
          ],
    },
  };
}

export const revalidate = 43200; // Revalidate every 12 hours (43200 seconds)

/**
 * Prerender the profiles the sitemap lists: one per publishing author.
 *
 * Members without a published article have no public list to discover them
 * from either, so they render on first request and still benefit from the
 * cached responses behind them.
 */
export async function generateStaticParams() {
  const { rows } = await allBlogsForBuild();
  const seen = new Set<string>();

  for (const row of rows) {
    const username = row.author?.username;
    if (username) seen.add(username);
  }

  return [...seen].map((username) => ({ username }));
}

const GetUserByIdPage = async ({ params }: Props) => {
  const { username: routeUsername } = await params;
  const handle = usernameFromRoute(routeUsername);

  // A handle this member gave up answers a permanent redirect to the one they
  // hold now. Checked before the profile read, because the old handle resolves
  // to nobody by design.
  await redirectRetiredHandle(handle);

  const data = await getUserByUsername(handle);

  const user = (data?.data as IUser) ?? undefined;

  if (!user?._id) {
    return (
      <section className="py-16 lg:py-24">
        <Container>
          <div className="mx-auto max-w-md text-center">
            <p className="tth-label text-primary-accessible">404</p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight">
              We could not find that member
            </h1>
            <p className="mt-2 text-default-600">
              The profile may have been removed, or the link may be wrong.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/" radius="lg" color="primary">
                Back to the feed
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

  const blogsData = await getBlogsByUserId(user._id, {
    limit: String(PROFILE_PAGE_SIZE),
    page: "1",
  }).catch(() => null);
  const blogs = Array.isArray(blogsData?.data)
    ? (blogsData.data as IBlog[])
    : [];
  const totalBlogs = Number.isFinite(Number(blogsData?.meta?.total))
    ? Number(blogsData?.meta?.total)
    : blogs.length;

  const displayName = user.fullName || user.username || handle;
  const profilePath = publicProfilePath(user.username ?? handle);

  return (
    <section className="py-10 lg:py-14">
      <Container>
        <div className="mx-auto w-full max-w-read">
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "ProfilePage",
              url: absoluteUrl(profilePath),
              dateCreated: user.createdAt,
              mainEntity: {
                "@type": "Person",
                name: displayName,
                alternateName: user.username ? `@${user.username}` : undefined,
                identifier: user._id,
                description: user.bio || undefined,
                image: user.profilePicture || undefined,
                url: absoluteUrl(profilePath),
              },
            }}
          />
          <JsonLd
            data={breadcrumbLd([
              { name: "Home", path: "/" },
              { name: displayName, path: profilePath },
            ])}
          />
          <NavbarTitle
            title={displayName}
            verified={Boolean(user.isVerified)}
            subtitle={`${totalBlogs.toLocaleString()} ${totalBlogs === 1 ? "article" : "articles"}`}
          />
          <ProfileHeader
            user={user}
            blogCount={totalBlogs}
            actions={
              <>
                <ProfileShareDropdown
                  profileUrl={publicProfilePath(user.username ?? handle)}
                />
                {user._id && <FollowUnFollowButton id={user._id} />}
              </>
            }
          />

          <section className="mt-10" aria-labelledby="profile-articles">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2
                id="profile-articles"
                className="text-xl font-bold tracking-tight"
              >
                Articles
              </h2>
              <p className="text-sm tabular-nums text-default-600">
                {totalBlogs === 1
                  ? "1 published article · newest first"
                  : `${totalBlogs.toLocaleString()} published articles · newest first`}
              </p>
            </div>

            <div className="mt-5">
              <ProfileArticleList
                userId={user._id}
                initialBlogs={blogs}
                total={totalBlogs}
                emptyMessage={`${user.fullName || "This member"} has not published an article yet.`}
              />
            </div>
          </section>

          {/* A profile with fewer than three published articles has no list to
              frame an ad: nothing to put the unit after. */}
          {totalBlogs >= 3 && (
            <AdSlot variant="display" placement="member-profile-end" />
          )}
        </div>
      </Container>
    </section>
  );
};

export default GetUserByIdPage;
