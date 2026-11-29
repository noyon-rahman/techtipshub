import { AdminPageHeader, RouteSpinner } from "@/components/kit";
import { useAdminTitle } from "@/components/shell/use-admin-title";
import { useUser } from "@/context/user.provider";
import { siteUrl } from "@/lib/blog-routes";
import {
  getBlogsByUserId,
  readProfile,
  type IProfileBody,
} from "@/services/profile";
import type { IBlog, IUser } from "@techtipshub/shared";
import { useEffect, useState } from "react";
import { BiSupport } from "react-icons/bi";
import ButtonLink from "./profile/button-link";
import { publicProfileUrl } from "./profile/public-profile";
import ProfileArticleList from "./profile/profile-article-list";
import ProfileHeader from "./profile/profile-header";
import ProfileOwnPage from "./profile/profile-own";
import ProfileShareDropdown from "./profile/profile-share-dropdown";
import SectionCard from "./profile/section-card";

const PROFILE_PAGE_SIZE = 8;

const listingsPath = "/articles";
// The shell names its composer at this address and the top bar links it too.
const composerPath = "/articles/new";

/**
 * The admin's own profile (`/profile`).
 *
 * The same page the site shows a member, inside the admin shell: the identity
 * block, the inline editor, the account switches and the article list. The
 * account comes from `useUser()` and is read again from the API on mount,
 * because the session answer carries only the summary the shell needs.
 */
export default function ProfileScreen() {
  useAdminTitle("Profile");

  const { user: sessionUser, setUser } = useUser();

  const [profile, setProfile] = useState<IUser | null>(sessionUser);
  const [blogs, setBlogs] = useState<IBlog[]>([]);
  const [totalBlogs, setTotalBlogs] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const result = await readProfile();

      if (cancelled) return;

      if (!result.success || !result.data?._id) {
        setFailure(
          result.message ||
            "Something went wrong while loading your account. Try again in a moment.",
        );
        setStatus("error");
        return;
      }

      const account = result.data;
      setProfile(account);
      setUser(account);

      const blogPage: IProfileBody<IBlog[]> = await getBlogsByUserId(
        account._id,
        { limit: String(PROFILE_PAGE_SIZE), page: "1" },
      );

      if (cancelled) return;

      const rows = Array.isArray(blogPage.data) ? blogPage.data : [];
      const total = Number(blogPage.meta?.total);

      setBlogs(rows);
      setTotalBlogs(Number.isFinite(total) ? total : rows.length);
      setStatus("ready");
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [setUser]);

  /** A save changed the account: read it again and hand the answer to the shell. */
  const refresh = async () => {
    const result = await readProfile();

    if (result.success && result.data) {
      setProfile(result.data);
      setUser(result.data);
    }
  };

  if (status === "loading") {
    return <RouteSpinner />;
  }

  if (status === "error" || !profile) {
    return (
      <div>
        <AdminPageHeader
          title="Your profile"
          description="Manage your admin identity, handle, account preferences and published articles."
        />
        <div className="rounded-xl border border-default/60 bg-content-1 px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--type-editorial)] text-lg font-semibold tracking-[-0.015em]">
            We could not load your profile
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-default-600">
            {failure ||
              "Something went wrong while loading your account. Try again in a moment."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/login" radius="lg" color="primary">
              Sign in again
            </ButtonLink>
            <ButtonLink
              href={`${siteUrl}/contact`}
              external
              radius="lg"
              variant="bordered"
              startContent={<BiSupport />}
            >
              Contact support
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Your profile"
        description="Manage your admin identity, handle, account preferences and published articles."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href={listingsPath} radius="lg" variant="bordered">
              Manage articles
            </ButtonLink>
            <ButtonLink href={composerPath} radius="lg" color="primary">
              Write article
            </ButtonLink>
            <ProfileShareDropdown
              profileUrl={publicProfileUrl(profile.username)}
            />
          </div>
        }
      />

      <div className="rounded-xl border border-default/60 bg-content-1 p-5 sm:p-6">
        <ProfileHeader user={profile} blogCount={totalBlogs} />
        <ProfileOwnPage
          key={profile.updatedAt ?? "profile"}
          user={profile}
          onSaved={() => void refresh()}
        />
      </div>

      <SectionCard
        title="Your articles"
        description={
          totalBlogs === 0
            ? "Nothing published yet."
            : `${totalBlogs.toLocaleString()} published, newest first.`
        }
        action={
          totalBlogs === 0 ? (
            <ButtonLink
              href={composerPath}
              size="sm"
              radius="lg"
              color="primary"
            >
              Start writing
            </ButtonLink>
          ) : undefined
        }
      >
        <ProfileArticleList
          key={profile._id}
          userId={profile._id}
          initialBlogs={blogs}
          total={totalBlogs}
          emptyMessage="You have not published anything yet. Your first article starts here."
        />
      </SectionCard>
    </div>
  );
}
